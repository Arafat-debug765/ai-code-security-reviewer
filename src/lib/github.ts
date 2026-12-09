import { App } from '@octokit/app';
import { Octokit } from '@octokit/rest';
import type { ScanResult } from '@/types';
import { COMMENT_MARKER, renderComment } from './comment-renderer';

export { renderComment };

/**
 * GitHub App client. Used to authenticate as an installation and post
 * PR comments. Lazily instantiated so missing env vars don't crash
 * the CLI workflow (which doesn't need GitHub credentials).
 */

let _app: App | null = null;

function getApp(): App {
  if (_app) return _app;
  const appId = process.env.GITHUB_APP_ID;
  const privateKey = process.env.GITHUB_APP_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!appId || !privateKey) {
    throw new Error(
      'GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY must be set to use GitHub features.',
    );
  }
  _app = new App({ appId, privateKey });
  return _app;
}

/**
 * Get an Octokit client authenticated as a specific installation.
 */
export async function getInstallationOctokit(
  installationId: number,
): Promise<Octokit> {
  const app = getApp();
  return (await app.getInstallationOctokit(installationId)) as unknown as Octokit;
}

/**
 * Post the scan result as a single PR comment, with collapsible sections per
 * finding. On later pushes the same comment is edited in place (found by
 * COMMENT_MARKER), so the PR thread gets one bot comment, not one per commit.
 */
export async function postScanComment(args: {
  installationId: number;
  owner: string;
  repo: string;
  prNumber: number;
  result: ScanResult;
}): Promise<void> {
  const octokit = await getInstallationOctokit(args.installationId);
  const body = renderComment(args.result);
  const target = { owner: args.owner, repo: args.repo };

  const comments = await octokit.paginate(octokit.issues.listComments, {
    ...target,
    issue_number: args.prNumber,
    per_page: 100,
  });
  // Match on the bot author too, so a human quoting the marker can't make
  // us overwrite (or fail to edit) their comment.
  const existing = comments.find(
    (c) => c.user?.type === 'Bot' && c.body?.startsWith(COMMENT_MARKER),
  );

  if (existing) {
    await octokit.issues.updateComment({ ...target, comment_id: existing.id, body });
  } else {
    await octokit.issues.createComment({ ...target, issue_number: args.prNumber, body });
  }
}
