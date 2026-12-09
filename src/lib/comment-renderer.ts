import type { ReviewedFinding, ScanResult } from '@/types';

// Hidden marker so the bot can find and update its own comment instead of
// posting a new one on every push.
export const COMMENT_MARKER = '<!-- vulnsift -->';

/**
 * Format a ScanResult as a markdown PR comment.
 * Pure function — no GitHub/Octokit dependencies, safe to use from the CLI.
 */
export function renderComment(result: ScanResult): string {
  return `${COMMENT_MARKER}\n${renderBody(result)}`;
}

function renderBody(result: ScanResult): string {
  const { stats } = result;
  // Only Claude-confirmed findings reach the PR; the rest are likely false
  // positives (still stored in the DB for the review tool).
  const findings = result.findings.filter((f) => f.confirmed);

  if (findings.length === 0) {
    return `### 🛡️ Security review

No issues found across ${count(stats.semgrepFindings, 'candidate')} in ${Math.round(stats.durationMs / 1000)}s.

<sub>Powered by VulnSift</sub>`;
  }

  const groupedBySeverity: Record<string, ReviewedFinding[]> = {};
  for (const f of findings) {
    (groupedBySeverity[f.severity] ??= []).push(f);
  }

  const sections: string[] = [];
  for (const sev of ['critical', 'high', 'medium', 'low', 'info'] as const) {
    const group = groupedBySeverity[sev];
    if (!group?.length) continue;
    for (const f of group) {
      sections.push(renderFinding(f));
    }
  }

  return `### 🛡️ Security review — ${findings.length} issue${findings.length === 1 ? '' : 's'} found

${sections.join('\n\n')}

---
<sub>Scanned ${count(stats.semgrepFindings, 'candidate')}, suppressed ${count(stats.falsePositives, 'likely false positive')}. Powered by VulnSift.</sub>`;
}

function renderFinding(f: ReviewedFinding): string {
  const emoji = severityEmoji(f.severity);
  const fix = f.suggestedFix
    ? `\n\n**Suggested fix:**\n${f.suggestedFix}\n`
    : '';
  return `<details>
<summary>${emoji} <strong>${f.severity.toUpperCase()}</strong> · ${f.category} · ${f.filePath}:${f.startLine}</summary>

${f.llmExplanation}
${fix}
<sub>Rule: \`${f.ruleId}\` · Confidence: ${f.confidence}</sub>
</details>`;
}

function severityEmoji(s: string): string {
  return (
    {
      critical: '🚨',
      high: '⚠️',
      medium: '🔶',
      low: '🔹',
      info: 'ℹ️',
    } as Record<string, string>
  )[s] ?? '🔹';
}
function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`;
}
