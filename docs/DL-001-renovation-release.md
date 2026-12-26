# DL-001 renovation — release notes (The Easy Tie)

Branch: `renovation/scenarios-training-cases` · Base: `main`

This pass reworks **DL-001 "The Easy Tie"** into the brief's abstract-units
capacity-planning exercise and generalizes the one shared Decision Lab engine to
support it, with **Guided / Independent modes**. It is **not deployed** — all work
is on the branch above.

## What changed

- **Capacity screen (abstract load units).** DL-001's decision is now a planning
  screen: modeled path limit 100, existing demand 72, requested block 36, room at
  the tie 50 → complete-path headroom 28, the full request exceeds it by 8. All
  numbers derive from one fixture (`planning.variants`) via `deriveCapacity`.
- **Blocked preview (non-committing).** Proposing the full block when it exceeds
  headroom shows a blocked preview naming the affected element; committed network
  state is unchanged and the learner recovers (e.g. defers).
- **Defer outcome + crew follow-up + handoff.** Four+ decision points on the path:
  assess → capacity screen → crew follow-up (with a competing routine message) →
  document the planning conclusion (never an authorization).
- **Replay variant.** Replay rotates to demand 58 → the full 36-unit block fits with
  6 remaining, so "always defer" fails. The capacity math and the alternate variant
  are covered by tests.
- **Two modes.** Guided adds hints / "Why?" / immediate feedback and retries a flawed
  choice in place; Independent ends the attempt in a simulated training stop on a
  critical unsupported choice (authorize the close, tell the crew to close, record
  authorization), shown in the debrief with replay preserved.
- **Routes.** Canonical `/scenarios` and `/scenarios/dl-001-the-easy-tie`. Old
  `/decision-labs`, `/labs/dl-001`, and `/labs/:slug` permanently redirect. Homepage
  headline/sentence/CTAs, nav, sitemap, catalog, and internal links updated.
- **Production safety.** `GridOps-Brief/` and `.DS_Store` git-ignored; verified the
  brief, mockup, and brand drop do not appear in `.next` or `public/`.

## Commands run (local)

| Command | Result |
|---|---|
| `npm run typecheck` | pass (clean after `.next` cache cleared) |
| `npm run lint` | pass — no warnings or errors |
| `npm test` | pass — 11 engine groups (see below) |
| `npm run build` | pass — 22 static routes; `/scenarios/dl-001-the-easy-tie` prerendered |
| `npm start` + curl smoke | `/`, `/scenarios`, case page = 200; old URLs 308 → canonical; sitemap uses `/scenarios` only |
| contact API (`POST /api/lead`) | empty body → 422 validation (no email); honeypot → `ok:true, delivered:false` (no real inquiry sent) |

### Test evidence (`npm test`)

Capacity math (base 28 / exceeds 8; variant 42 / remaining 6) · blocked preview is
non-committing and recoverable → defer · base happy path (defer → hold → record →
debrief) · replay variant (full fits; "always defer" flagged) · independent training
stop → debrief · guided correction + retry · request-info pause (no commit, not
penalized) · duplicate clicks / double submission ignored · state isolation + variant
rotation on reset · every reachable decision state has a valid way forward · SME
register coverage.

## Not done this session (deferred, by agreement)

- **DL-002 "The Lying Switch"** — not built. `/scenarios` lists it as planned only.
- **Animated Three.js / Canvas field scenes** — DL-001 still uses the static hero
  image + interactive SVG one-line; no WebGL yet.
- **Mobile Field/Diagram/Evidence/Log tabbed layout** and the 55/45 field-scene
  split — current responsive layout retained.
- **Browser screenshot QA at 390×844 / 844×390 / 1440×900, reduced-motion, keyboard,
  forced graphics fallback** — no browser-automation tool is installed, so this was
  not performed. Verification above is server-level (served HTML + status codes), not
  a full in-browser play.

## Rollback

Nothing is deployed from this branch. To discard:

- Local: `git checkout main` (the branch is unmerged; `git branch -D
  renovation/scenarios-training-cases` to delete it).
- If merged/deployed later: `git revert e4537a4 920101d` (newest first) or redeploy
  the last good `main` revision. The two commits are self-contained; the old
  `/decision-labs` and `/labs/dl-001` URLs are preserved via redirects, so reverting
  restores the previous route structure cleanly.

## Deploy / go-live

Deploys via Vercel's GitHub integration — **pushing to `main` publishes to
production.** This branch has not been pushed. Before go-live: push the branch, open
a PR, confirm the Vercel preview URL plays end to end, then merge to `main` with
explicit approval.
