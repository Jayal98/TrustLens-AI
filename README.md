# TrustLens AI — Verify before you trust

A privacy-first digital trust assistant for screening suspicious messages, job offers, links and viral claims. Designed as an original portfolio project; does not claim to prove fraud or fact-check content.

## Features
- Explainable, deterministic warning-sign analysis in the browser, with no data storage or external network calls for local screening.
- Category-specific verification steps, URL structure review (links are never visited), fictional demonstration examples, and a copyable report excluding the original message.
- Optional generative AI explanations in English, Telugu or Spanish. Only a fixed allowlist of indicator names and the category are sent to a configured provider after explicit opt-in. Original messages and links are not sent.
- Accessible, responsive interface; no registration or paid dependencies needed for core features.
- Node.js HTTP API with input validation, security headers, a restricted asset allowlist, and timeout/fallback handling.
- Automated unit and HTTP integration tests using Node's built-in test runner.

## Run
Requires Node.js 22 or newer. No dependency installation.

```sh
npm start
# Open http://127.0.0.1:3000
npm test
npm run check
```

## Optional AI
The core works without any API key. For AI explanations set these environment variables before starting:

- AI_ENDPOINT — trusted HTTPS chat-completions endpoint, or local loopback endpoint.
- AI_MODEL — model identifier.
- AI_KEY — provider API key (do not commit, put into screenshots, or paste into the app).
- PORT — optional local port, defaults to 3000.

Use a trusted provider and check its privacy terms; provider fees may apply. The app sends the selected language, category and detected fixed-label indicators only after consent. The server does not receive raw input for screening, but network/provider logs can exist. AI summaries may be inaccurate and must not be treated as verification.

## Architecture
Browser UI → shared deterministic engine → locally rendered report
Optional opt-in → Node.js /api/explain → allowlisted indicator summary → configured AI provider → plain-text explanation.

## Scope and limitations
This is a functional MVP, not a security product. The score counts matched heuristics; it is not a fraud probability. Pattern matching is English-first and cannot establish truth, identity, ownership, current domain reputation or website safety. No OCR, image uploads, browser extension or live source retrieval yet. AI translation is optional. Do not use this to make automated high-impact decisions. Verify independently before acting.

## Test coverage
- Upfront fees, urgency, credential requests, benign input and suspicious URL structure.
- Claim uncertainty and input validation.
- AI opt-in, allowlisted payloads, refusal to forward raw input, and unconfigured-provider fallback.
- Static asset exposure restrictions.
