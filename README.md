<div align="center">

<img src="./public/favicon.svg" width="72" height="72" alt="AI Code Security Viewer logo" />

# AI Code Security Viewer

### Catch security bugs before they ship.

AI-powered security review on **every pull request**. Semgrep finds the candidates, Claude kills the false positives — you get real, exploitable findings as PR comments, without the noise of enterprise SAST.

<p>
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-34D399?style=flat-square" />
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000?style=flat-square&logo=next.js" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-22D3EE?style=flat-square&logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Powered by Claude" src="https://img.shields.io/badge/Filtered_by-Claude-A78BFA?style=flat-square" />
  <img alt="Semgrep" src="https://img.shields.io/badge/Recall-Semgrep-1B1F23?style=flat-square" />
  <img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-FBBF24?style=flat-square" />
</p>

<img src="./public/og.png" width="820" alt="AI Code Security Viewer — catch security bugs before they ship" />

</div>

---

## Why this exists

Enterprise SAST tools (Snyk, Veracode, Semgrep Pro) cost hundreds per developer per month and drown small teams in false positives. Indie hackers shipping fast on **Next.js + Supabase + Vercel** have no affordable, low-noise option — yet they're the most exposed: leaked API keys, broken auth, IDOR bugs in public APIs.

This tool fills that gap with a focused ruleset for common indie-hacker stacks, plus an LLM filter that removes the obvious false positives **before** they hit your PR.

```
Pull request  ─▶  Semgrep (recall)  ─▶  Claude (precision)  ─▶  One clean PR comment
                  10–50 candidates      drops false positives     real findings + fixes
```

Semgrep is the recall engine — fast, deterministic, finds candidates. Claude is the precision filter — kills the noise and explains what's left, in context, with a suggested fix. The combination is what makes it usable on real PRs without tuning developers out.

---

## What it catches

| Class | Example |
| --- | --- |
| 🔑 **Hardcoded secrets** | Anthropic / OpenAI / AWS / Stripe / GitHub / JWT keys, incl. `NEXT_PUBLIC_*` leaks |
| 🔒 **Missing auth checks** | API routes reading or mutating data without verifying the caller |
| 🗄️ **IDOR** | User-supplied `id` trusted in Prisma / raw SQL without an ownership check |
| 🌐 **SSRF & open redirects** | User-controlled URLs passed to `fetch` / `redirect` |
| 🐛 **SQL & command injection** | Raw queries and `eval`/`exec` built from untrusted input |
| 🍪 **Insecure config** | Wildcard CORS, missing cookie flags, weak JWT settings |

See [`semgrep-rules/`](semgrep-rules/) for the full ruleset — add your own patterns and Claude will filter and explain their findings just like the built-ins.

---

## Quick start (5 minutes)

**Prerequisites:** Node.js ≥ 20 · [Semgrep](https://semgrep.dev) (`pipx install semgrep`) · an [Anthropic API key](https://console.anthropic.com).

```bash
# 1. Install deps
npm install

# 2. Configure
cp .env.example .env
#    → paste your ANTHROPIC_API_KEY

# 3. Scan any local repo
npm run scan -- ./path/to/some/repo

# 4. See the cost / token breakdown
npm run scan -- ./path/to/some/repo --bench

# 5. Preview the PR comment it would post
npm run scan -- ./path/to/some/repo --preview
```

The CLI needs neither GitHub nor a database — use it to iterate on the prompt and ruleset before wiring up the GitHub App.

### Run the web app

```bash
npm run dev            # marketing site + local review tool at http://localhost:3000
npm run build && npm start   # production build
```

---

## Cost per scan

Default model: `claude-sonnet-4-5` ($3 / $15 per million input / output tokens).

A typical PR scan (~5 candidates) uses ~5,000 input + ~1,000 output tokens ≈ **$0.03**. A free-tier user doing 50 scans/month costs about **$1.50** in API fees — comfortably under a $19/repo/month paid plan. Run `npm run scan -- <path> --bench` for exact numbers on your repos.

---

## Project layout

```
src/
  app/                     # Next.js App Router — marketing site, review tool, API routes
  components/site/         # Navbar, Footer, animated hero, 3D scan visual, scroll-reveal
  lib/
    scanner.ts             # Orchestrator: Semgrep → Claude → results
    semgrep.ts             # Semgrep CLI wrapper
    claude.ts              # LLM false-positive filter
    github.ts              # PR comment posting
    review-store.ts        # Local review-tool data (path-traversal hardened)
  prompts/
    security-review.ts     # The system prompt (the most important file)
semgrep-rules/             # Custom ruleset — the seed for detection quality
scripts/scan-local.ts      # The CLI you can run today
```

Full details in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · setup in [`docs/SETUP.md`](docs/SETUP.md) · plan in [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

## Tech & production notes

- **Next.js 15 / React 19 / TypeScript (strict)** with a hand-built, zero-dependency animated UI — no heavy 3D libraries, tiny bundle (~110 kB First Load JS).
- **Security headers** (CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, referrer policy) applied to every route.
- **Accessible by default** — visible focus rings, skip link, semantic SVG icons (no emoji in the UI), and full `prefers-reduced-motion` support.
- **SEO ready** — Open Graph + Twitter cards, JSON-LD, sitemap, and web manifest generated automatically.

---

## Roadmap

- **Weekend 1 ✅** — CLI scanner with the Semgrep + Claude pipeline
- **Weekend 2 ✅** — GitHub App, webhook handler, PR comments
- **Weekend 3** — Dashboard, GitHub auth, marketplace listing
- **Weekend 4** — Stripe billing and launch

---

## Contributing

Issues and PRs welcome. The most valuable contributions:

1. **New Semgrep rules** for common indie-hacker bug patterns ([`semgrep-rules/`](semgrep-rules/)).
2. **Prompt improvements** that cut false positives without missing real bugs — measure in `scan-results/` with the built-in review tool.
3. **Framework adapters** — Express, Fastify, Hono detection patterns for the auth ruleset.

---

## License

[MIT](LICENSE) — free to use, modify, and ship.
