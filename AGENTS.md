# AGENTS.md

Guidelines for coding agents working in **雀习堂 · 成都麻将训练场** (`https://mj.neepoo.dev/`).

## Project Overview

Zero-build, zero-runtime-dependency static web app for practicing **Sichuan Mahjong (血战到底)**. Deployed as Cloudflare Workers Static Assets (`wrangler.jsonc`, serving only `./public`). Must also work when `public/index.html` is opened directly via `file://` (no ES module imports, no bundler, no backend).

## Architecture & Script Load Order

Scripts in `public/index.html` run with `defer` and share global scope in this exact order:

1. `public/engine.js` — Core DP shanten (`suitScore`, `distance`), `analyze`, `tally`, `deal`, `question`, `suitKeepValue`, `rankMissingSuits`, `evaluateFan`.
2. `public/art.js` — Tile SVG artwork (`face`, `tile`, `handTiles`, `miniDraws`), UI icons, optional numeric corner badge (`showIdx` in `localStorage['quetang-idx']`).
3. `public/lessons.js` — Beijing-time daily challenge (`daily`, `seeded`), `splitWin`, `waits`, procedural pure-suit `flushWaitHand` (incl. 七对/龙七对), `evalExchangePick`, `chainMissingTask`, `exchangeOrMissing`, `special` (incl. 1-shanten pong & 龙七对 kong traps).
4. `public/course.js` — 23-stage learning path (`stages`, `examples`, `progressData` in `localStorage['quetang-course']`), daily header, special mode UI & step-by-step explanations.
5. `public/reader.js` — 36 illustrated self-quiz chapters (26 foundational + 10 Blood Battle mastery; `reads` in `localStorage['quetang-reader']`).
6. `public/strategy.js` — Best-quality decomposition display (`solveSuitDecomp`, `groupLeftovers`, `detectComposites`, `structure`, handling 4-of-a-kind 虚听), EV scenarios with hand diagrams (`evScenario`), 1-shanten step-2 good-shape% & avg outs (`evalStep2`).
7. `public/real.js` — Defense/endgame drills (`mode 8`: 定缺, 现物, 绝张, 壁/断张, 攻防推拉, 残局防花猪/查叫) and lightweight **4-player Blood Battle sandbox** (`page 6`, `simLogs` in `localStorage['quetang-sims']`, full visible discard rivers, 3 rule-based AI opponents, 换三张 → 定缺 → 碰/明杠/暗杠/补杠/抢杠胡/荣胡/一炮多响/自摸/杠上花/杠上炮/呼叫转移/海底捞月 → 查花猪/查大叫).
8. `public/analyzer.js` — Hand Replay Analyzer (`page 7`), supporting closed 13/14-tile hands, open hands (副露/碰杠), 13-tile 3-suit opening 定缺 ranking, unique-draw diff, text parser (`34689万 11247788条` / `123m456s789p`), and copyable report.
9. `public/app.js` — Main app state, routing (`page 0..7`), timed drills (`localStorage['quetang-pace']`), mistake-book filter, weakness diagnosis, JSON backup export/import, keyboard shortcuts (`Enter`, `0-9`, double-click discard), and `<dialog closedby="any">` with Safari fallback.

Note: `public/engine.js` is also imported directly by `test.cjs` via CommonJS (`if (typeof module !== 'undefined') module.exports = ...`). Other scripts are loaded in tests via `new Function(...)`.

## Domain Rules & Guardrails

- **Scoring rule boundary (explicit user requirement)**:
  - **Include**: 清一色 (+2番), 七对 (+2番), 龙七对 (+2番 + 根), 对对胡 (+1番), 金钩钓 (+1番), 每根 (+1番), 平胡 (0番), plus sandbox events 杠上花/杠上炮/抢杠胡/海底捞月 (+1番 each) and 刮风下雨/呼叫转移/查花猪/查大叫.
  - **DO NOT include**: `带幺九` or `将对`.
- **Tile encoding**: `0..8` 万, `9..17` 条, `18..26` 筒 (4 copies each, 108 total).
- **Missing suit evaluation**: Always use `rankMissingSuits(hand)` / `suitKeepValue(sc)` from `public/engine.js`. Do not use `cnt + distance(rem) * 2` (it double-counts `cnt`).
- **4-player sandbox invariants** (must hold across all turns & games):
  - `aiPickExchange(hand)` must always return **exactly 3** same-suit tiles (even when the shortest suit ≥ 3 has 5+ tiles).
  - Total tiles across wall + hands + drawn + melds + rivers must remain exactly **108** (don't double-count Ron win tiles left in discarder's river).
  - Active turn shape must satisfy `closedTiles + melds.length * 3 === 14`.
  - End-of-game scores must sum to **0** (strict zero-sum).
  - Only completed games (`reason !== 'manual'`) should be written to `simLogs`.
- **Defense drill invariants**:
  - Total occurrences of any tile across melds + river + hand must be `<= 4`.
  - Endgame pong drills must hold exactly `2` copies of `t` (never `3`, which is a point-kong).
  - 绝张 (`avoid sub=2`) prompts must not reveal the safe tile name in the question text.
- **Strict CSP compliance (`public/_headers`)**:
  - Policy: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`.
  - **No inline `style="..."` attributes, no `el.style.*` mutations, and no inline `<script>` / event handlers.** Use semantic HTML/CSS (e.g., `<progress>` for dynamic bars). Note: `file://` does NOT enforce `_headers` CSP — always test the deployed HTTPS URL or local HTTP server with those headers.
- **Public assets**: Only `public/` is deployed. Never place credentials, config secrets, or local debug files inside `public/`.
- **Persistence keys** (preserve backward compatibility):
  - `quetang-v1` (practice logs, capped at 500)
  - `quetang-course` (per-stage recent 5 independent results)
  - `quetang-reader` (36 classroom chapter completion map)
  - `quetang-sims` (completed 4-player sandbox game summaries, capped at 100)
  - `quetang-idx` (`'1'`/`'0'` tile numeric corner badge)
  - `quetang-pace` (`0` / `8` / `12` seconds)

## Verification Commands

Run all unit tests after logic changes:

```sh
node test.cjs
node study-test.cjs
node strategy-test.cjs
```

Run Playwright Chrome E2E checks (desktop 1360px + mobile 390px, zero JS/CSP errors, zero horizontal overflow; generates ignored `*.png` screenshots in repo root):

```sh
node check.cjs
node study-ui.cjs
# Or verify live deployment (tests strict CSP headers too):
node check.cjs https://mj.neepoo.dev/
node study-ui.cjs https://mj.neepoo.dev/
```

## Deployment

Use Wrangler (configured via `wrangler.jsonc`):

```sh
npx wrangler deploy
```

Always check `public/` contents before deploying and run `check.cjs` / `study-ui.cjs` against `https://mj.neepoo.dev/` afterwards to confirm strict CSP passes.
