import { promises as fs } from 'node:fs';
import path from 'node:path';
import { runSemgrep } from './semgrep';
import { reviewFinding } from './claude';
import type { ScanInput, ScanResult, SemgrepFinding } from '@/types';

const CONCURRENCY = 4; // parallel Claude calls
const CONTEXT_LINES = 8; // lines above/below for surrounding context

/**
 * Resolve `candidate` to a regular file inside `root`, or null.
 *
 * Scanned code is untrusted: a PR can add a symlink such as
 * `config.js -> /proc/self/environ` or `-> ../../app/.env`. Reading it
 * would send server secrets to Claude and print them in the PR comment.
 * realpath follows every link, so the containment check sees the real target.
 */
export async function resolveInsideRoot(
  root: string,
  candidate: string,
): Promise<string | null> {
  try {
    const realRoot = await fs.realpath(root);
    const realPath = await fs.realpath(path.resolve(realRoot, candidate));
    const rel = path.relative(realRoot, realPath);
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return null;
    const stat = await fs.stat(realPath);
    return stat.isFile() ? realPath : null;
  } catch {
    return null; // missing, unreadable or dangling link
  }
}

/**
 * Main scanning pipeline.
 *
 *   1. Run Semgrep against the target -> raw candidate findings
 *   2. For each finding, fetch surrounding code context
 *   3. Send each (finding + context) to Claude for confirm/reject
 *   4. Return only confirmed findings (plus stats for billing/analytics)
 */
export async function scan(input: ScanInput): Promise<ScanResult> {
  const startedAt = Date.now();

  // Only hand Semgrep files that really live in the checkout. An explicit
  // list that filters down to nothing means "nothing to scan", never
  // "scan everything", which is what runSemgrep does with an empty list.
  let changedFiles: string[] | undefined;
  if (input.changedFiles) {
    const resolved = await Promise.all(
      input.changedFiles.map((f) => resolveInsideRoot(input.target, f)),
    );
    changedFiles = resolved.filter((f): f is string => f !== null);
    if (changedFiles.length === 0) {
      return emptyResult(0, startedAt);
    }
  }

  const rawFindings = await runSemgrep({ target: input.target, changedFiles });

  // Belt and braces for whole-directory scans: drop any finding whose file
  // resolves outside the checkout, so its snippet never reaches Claude or a comment.
  const semgrepFindings: SemgrepFinding[] = [];
  for (const f of rawFindings) {
    if (await resolveInsideRoot(input.target, f.filePath)) semgrepFindings.push(f);
  }

  const reviewed = await reviewInBatches(input.target, semgrepFindings);

  const confirmed = reviewed.filter((r) => r.reviewed.confirmed);
  const falsePositives = reviewed.length - confirmed.length;

  const tokensUsed = reviewed.reduce(
    (acc, r) => ({
      input: acc.input + r.usage.input,
      output: acc.output + r.usage.output,
    }),
    { input: 0, output: 0 },
  );

  return {
    findings: reviewed.map((r) => r.reviewed),
    stats: {
      filesScanned: changedFiles?.length ?? -1,
      semgrepFindings: semgrepFindings.length,
      confirmedFindings: confirmed.length,
      falsePositives,
      durationMs: Date.now() - startedAt,
      tokensUsed,
    },
  };
}

/**
 * Process Semgrep findings through Claude with bounded concurrency.
 * Worker pool pattern: keeps `CONCURRENCY` calls in flight at all times.
 */
async function reviewInBatches(
  target: string,
  findings: SemgrepFinding[],
): Promise<Array<{ reviewed: Awaited<ReturnType<typeof reviewFinding>>['reviewed']; usage: { input: number; output: number } }>> {
  const results: Array<{
    reviewed: Awaited<ReturnType<typeof reviewFinding>>['reviewed'];
    usage: { input: number; output: number };
  }> = [];

  let idx = 0;
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (idx < findings.length) {
      const myIdx = idx++;
      const finding = findings[myIdx];
      try {
        const context = await fetchSurroundingContext(target, finding);
        const result = await reviewFinding(finding, context);
        results[myIdx] = result;
      } catch (err) {
        console.error("Failed to review finding:", {
          ruleId: finding.ruleId,
          location: `${finding.filePath}:${finding.startLine}`,
          error: err,
        });
        // On error, treat as unconfirmed to avoid noisy false positives.
        results[myIdx] = {
          reviewed: {
            ...finding,
            confirmed: false,
            confidence: 'low',
            llmExplanation: 'Review failed; finding suppressed.',
          },
          usage: { input: 0, output: 0 },
        };
      }
    }
  });

  await Promise.all(workers);
  return results;
}

function emptyResult(filesScanned: number, startedAt: number): ScanResult {
  return {
    findings: [],
    stats: {
      filesScanned,
      semgrepFindings: 0,
      confirmedFindings: 0,
      falsePositives: 0,
      durationMs: Date.now() - startedAt,
      tokensUsed: { input: 0, output: 0 },
    },
  };
}

/**
 * Read the file and return a snippet of lines around the finding.
 * This gives Claude more context than just the offending lines —
 * which dramatically reduces false positives.
 */
async function fetchSurroundingContext(
  target: string,
  finding: SemgrepFinding,
): Promise<string | undefined> {
  const fullPath = await resolveInsideRoot(target, finding.filePath);
  if (!fullPath) return undefined;

  try {
    const content = await fs.readFile(fullPath, 'utf8');
    const lines = content.split('\n');
    const start = Math.max(0, finding.startLine - 1 - CONTEXT_LINES);
    const end = Math.min(lines.length, finding.endLine + CONTEXT_LINES);
    return lines.slice(start, end).join('\n');
  } catch {
    return undefined;
  }
}
