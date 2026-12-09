/**
 * Unit tests for the pure parts of the pipeline. Run: npm test
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMENT_MARKER, renderComment } from '../src/lib/comment-renderer';
import { parseLLMResponse } from '../src/lib/claude';
import type { ReviewedFinding, ScanResult } from '../src/types';

function finding(over: Partial<ReviewedFinding>): ReviewedFinding {
  return {
    ruleId: 'js.sqli',
    category: 'injection',
    message: 'm',
    severity: 'high',
    filePath: 'src/db.ts',
    startLine: 10,
    endLine: 10,
    codeSnippet: 'q',
    confirmed: true,
    llmExplanation: 'explained',
    confidence: 'high',
    ...over,
  };
}

function result(findings: ReviewedFinding[]): ScanResult {
  return {
    findings,
    stats: {
      filesScanned: 1,
      semgrepFindings: findings.length,
      confirmedFindings: findings.filter((f) => f.confirmed).length,
      falsePositives: findings.filter((f) => !f.confirmed).length,
      durationMs: 1000,
      tokensUsed: { input: 0, output: 0 },
    },
  };
}

test('comment starts with the marker used to find and update it', () => {
  assert.ok(renderComment(result([])).startsWith(COMMENT_MARKER));
});

test('comment shows confirmed findings only', () => {
  const body = renderComment(
    result([
      finding({ filePath: 'real.ts' }),
      finding({ filePath: 'false-positive.ts', confirmed: false }),
    ]),
  );
  assert.match(body, /1 issue found/);
  assert.match(body, /Scanned 2 candidates, suppressed 1 likely false positive\./);
  assert.match(body, /real\.ts/);
  assert.doesNotMatch(body, /false-positive\.ts/);
});

test('all-unconfirmed result renders as no issues', () => {
  const body = renderComment(result([finding({ confirmed: false })]));
  assert.match(body, /No issues found/);
});

test('parseLLMResponse reads plain and fenced JSON', () => {
  const json = '{"confirmed":true,"confidence":"medium","explanation":"e","suggestedFix":"f"}';
  for (const raw of [json, '```json\n' + json + '\n```']) {
    assert.deepEqual(parseLLMResponse(raw), {
      confirmed: true,
      confidence: 'medium',
      explanation: 'e',
      suggestedFix: 'f',
    });
  }
});

test('parseLLMResponse falls back to low confidence on bad values', () => {
  assert.equal(parseLLMResponse('{"confirmed":true,"confidence":"sure"}').confidence, 'low');
});

test('parseLLMResponse suppresses unparseable output', () => {
  const orig = console.error;
  console.error = () => {};
  try {
    const parsed = parseLLMResponse('not json');
    assert.equal(parsed.confirmed, false);
    assert.equal(parsed.confidence, 'low');
  } finally {
    console.error = orig;
  }
});
