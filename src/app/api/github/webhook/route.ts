import { NextRequest, NextResponse, after } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

/**
 * GitHub webhook receiver.
 *
 * Weekend 2 deliverable. This handler:
 *   1. Verifies the webhook signature
 *   2. Handles `installation.created`, `installation_repositories.added`
 *      and `pull_request.opened|synchronize`
 *   3. For PRs: clones the repo at the head sha, scans changed files,
 *      posts a comment
 *
 * Implementation note: the Octokit / Prisma / scanner modules are imported
 * lazily inside the handlers. `@octokit/app` is ESM-only and cannot be
 * evaluated during Next's build-time page-data collection without crashing
 * ("Class extends value undefined"). Deferring the import to request time
 * keeps the route buildable while behaving identically at runtime.
 *
 * Production note: scanning inside an HTTP handler is fine for an MVP but
 * you'll want a background queue (Upstash QStash, Inngest, or Vercel Cron +
 * DB queue) once you have more than ~1 scan/minute.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300; // Vercel: max 5min on Pro plan; longer scans need a queue.

export async function POST(req: NextRequest): Promise<NextResponse> {
  const webhookSecret = process.env.GITHUB_APP_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: 'GITHUB_APP_WEBHOOK_SECRET not configured' },
      { status: 500 },
    );
  }

  const signature = req.headers.get('x-hub-signature-256');
  const event = req.headers.get('x-github-event');
  const deliveryId = req.headers.get('x-github-delivery');
  if (!signature || !event || !deliveryId) {
    return NextResponse.json({ error: 'Missing headers' }, { status: 400 });
  }

  const body = await req.text();

  const { Webhooks } = await import('@octokit/webhooks');
  const webhooks = new Webhooks({ secret: webhookSecret });
  const verified = await webhooks.verify(body, signature);
  if (!verified) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    if (event === 'installation' && payload.action === 'created') {
      await handleInstallationCreated(payload);
    } else if (
      event === 'pull_request' &&
      (payload.action === 'opened' || payload.action === 'synchronize')
    ) {
      // Return 200 fast so GitHub doesn't time us out. after() keeps the
      // function alive until the scan finishes; a bare unawaited promise is
      // frozen or killed on serverless hosts once the response is sent.
      after(() =>
        handlePullRequest(payload).catch((err) =>
          console.error('PR scan failed:', err),
        ),
      );
    } else if (event === 'installation_repositories') {
      await handleInstallationRepositories(payload);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Webhook handler error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

async function handleInstallationCreated(payload: any): Promise<void> {
  const { prisma } = await import('@/lib/db');
  const installation = payload.installation;
  await prisma.installation.upsert({
    where: { id: installation.id },
    create: {
      id: installation.id,
      accountLogin: installation.account.login,
      accountType: installation.account.type,
    },
    update: {
      accountLogin: installation.account.login,
      accountType: installation.account.type,
    },
  });

  await upsertRepos(installation.id, payload.repositories ?? []);
}

/**
 * Repos added to an existing installation. Removals need no handling: GitHub
 * stops sending events for them, and deleting the Repo row would cascade away
 * its scan history.
 */
async function handleInstallationRepositories(payload: any): Promise<void> {
  // The installation row may be missing if the app was installed before the
  // webhook was configured; register it first so the repo FK holds.
  await handleInstallationCreated({ installation: payload.installation });
  await upsertRepos(payload.installation.id, payload.repositories_added ?? []);
}

async function upsertRepos(installationId: number, repos: any[]): Promise<void> {
  const { prisma } = await import('@/lib/db');
  for (const repo of repos) {
    await prisma.repo.upsert({
      where: { githubId: BigInt(repo.id) },
      create: {
        githubId: BigInt(repo.id),
        fullName: repo.full_name,
        isPrivate: repo.private,
        installationId,
      },
      update: { fullName: repo.full_name, isPrivate: repo.private },
    });
  }
}

async function handlePullRequest(payload: any): Promise<void> {
  const { prisma } = await import('@/lib/db');
  const { getInstallationOctokit, postScanComment } = await import('@/lib/github');
  const { scan } = await import('@/lib/scanner');

  const installationId: number = payload.installation.id;
  const owner: string = payload.repository.owner.login;
  const repo: string = payload.repository.name;
  const prNumber: number = payload.pull_request.number;
  const headSha: string = payload.pull_request.head.sha;

  // Track the scan in the DB so we can enforce quotas later.
  const repoRecord = await prisma.repo.findUnique({
    where: { githubId: BigInt(payload.repository.id) },
  });
  if (!repoRecord) {
    console.warn(`Repo ${owner}/${repo} not registered; ignoring PR ${prNumber}`);
    return;
  }

  const scanRecord = await prisma.scan.create({
    data: {
      repoId: repoRecord.id,
      prNumber,
      commitSha: headSha,
      status: 'running',
    },
  });

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vulnsift-'));
  try {
    const octokit = await getInstallationOctokit(installationId);

    // 1. Fetch the list of files changed in the PR.
    //    per_page caps at 100; paginate so large PRs aren't silently truncated.
    const files = await octokit.paginate(octokit.pulls.listFiles, {
      owner,
      repo,
      pull_number: prNumber,
      per_page: 100,
    });
    const changedPaths = files
      .filter((f) => f.status !== 'removed')
      .map((f) => f.filename);

    // 2. Shallow-clone the head commit. For MVP we use git CLI; for
    //    higher volume you'd switch to GitHub's contents API or a
    //    persistent cache of repo state.
    const token = await getInstallationToken(installationId);
    const cloneUrl = `https://x-access-token:${token}@github.com/${owner}/${repo}.git`;
    await runGit(['clone', '--depth', '1', '--quiet', cloneUrl, tmpDir], token);
    await runGit(['-C', tmpDir, 'fetch', '--depth', '1', 'origin', headSha], token);
    await runGit(['-C', tmpDir, 'checkout', '--quiet', headSha], token);

    // 3. Scan only the changed files. scan() drops any path that is a
    //    symlink or otherwise resolves outside the checkout.
    const scanned = await scan({
      target: tmpDir,
      changedFiles: changedPaths.map((p) => path.join(tmpDir, p)),
    });

    // Report repo-relative paths: absolute ones leak the server's temp
    // layout into the PR comment. realpath because os.tmpdir() can be a
    // symlink (/var -> /private/var on macOS) and scan() returns real paths.
    const realTmp = await fs.realpath(tmpDir);
    const result = {
      ...scanned,
      findings: scanned.findings.map((f) => ({
        ...f,
        filePath: path.relative(realTmp, path.resolve(realTmp, f.filePath)),
      })),
    };

    // 4. Persist findings.
    await prisma.scan.update({
      where: { id: scanRecord.id },
      data: {
        status: 'complete',
        completedAt: new Date(),
        semgrepFindings: result.stats.semgrepFindings,
        confirmedFindings: result.stats.confirmedFindings,
        falsePositives: result.stats.falsePositives,
        durationMs: result.stats.durationMs,
        inputTokens: result.stats.tokensUsed.input,
        outputTokens: result.stats.tokensUsed.output,
        findings: {
          create: result.findings.map((f) => ({
            ruleId: f.ruleId,
            category: f.category,
            severity: f.severity,
            filePath: f.filePath,
            startLine: f.startLine,
            endLine: f.endLine,
            confirmed: f.confirmed,
            confidence: f.confidence,
            explanation: f.llmExplanation,
            suggestedFix: f.suggestedFix,
          })),
        },
      },
    });

    // 5. Post the PR comment.
    await postScanComment({
      installationId,
      owner,
      repo,
      prNumber,
      result,
    });
  } catch (err) {
    await prisma.scan.update({
      where: { id: scanRecord.id },
      data: {
        status: 'failed',
        errorMessage: (err as Error).message,
        completedAt: new Date(),
      },
    });
    throw err;
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function getInstallationToken(installationId: number): Promise<string> {
  // Octokit caches and refreshes this internally; we just need the raw
  // token string for the git clone URL.
  const { getInstallationOctokit } = await import('@/lib/github');
  const octokit = await getInstallationOctokit(installationId);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auth = await (octokit as any).auth();
  return auth.token;
}

/**
 * Run git. `secret` is scrubbed from the error: git echoes the remote URL,
 * token included, in some failures, and the message is stored in the DB
 * (scan.errorMessage) and written to the logs.
 */
function runGit(args: string[], secret: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('git', args, {
      stdio: 'pipe',
      // Never block on a credential prompt inside a request handler.
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    let stderr = '';
    proc.stderr.on('data', (c) => (stderr += c.toString()));
    proc.on('close', (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`git ${args[0]} failed: ${stderr.split(secret).join('***')}`)),
    );
    proc.on('error', reject);
  });
}
