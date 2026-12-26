# Technical validation register

Every value, rating, loading figure, and consequence in a Decision Lab is a
**fictional training value** for the fictional Summit Grid. None of it comes
from a real utility. Before public release, a qualified distribution
operations or engineering SME should review each item below and confirm it is
plausible, neutral, and not misleading as a teaching example.

In code, each item is marked with `sme(id, note)`, which sets
`status: "SME_VALIDATION_REQUIRED"`. `npm test` fails if any id in the
scenario config is missing from this file.

Status key: **Open** = not yet reviewed.

## DL-001 — The Easy Tie (capacity screen)

Source: `src/lib/scenarios/dl-001.ts`

DL-001 is a simplified **capacity-planning exercise** in **fictional amps (A)**.
The numbers are illustrative model values for a capacity screen — not real field ratings.
Every displayed capacity value and every piece of feedback is derived from a
single fixture (`planning.variants`) by `deriveCapacity` in the engine, so the
numbers shown and the explanations can never drift apart.

| ID | Item | Fictional value | What to validate | Status |
|---|---|---|---|---|
| DL001-FIXTURE-BASE | Base capacity fixture | limit 100 · demand 72 · request 36 · tie room 50 → headroom 28, exceeds by 8 | Reads clearly as a simplified model, not a field rating; arithmetic is the teaching point and is correct | Open |
| DL001-FIXTURE-VAR | Replay-variant fixture | limit 100 · demand 58 · request 36 · tie room 50 → headroom 42, 6 remaining | Demonstrates that "always defer" is wrong when the path has room; same tie/request, lighter load | Open |
| DL001-DEMAND | Existing demand on the alternate path | 72 (base) / 58 (variant) fictional A | Illustrative modeled current; the figure the tie point alone does not reveal | Open |
| DL001-LIMIT | Modeled complete-path limit | 100 fictional A | Stated as a property of the whole path, not the tie point | Open |
| DL001-TIEROOM | Room at the tie point | 50 fictional A | Deliberately larger than the request so the tie "looks available" (the trap) | Open |
| DL001-PATH-MAKEUP | Alternate path make-up | Smaller-conductor mid-section + load pocket between Cedar Flat and the tie | Qualitative only; no specific conductor sizes claimed. Explains why whole-path headroom < tie-point room | Open |
| DL001-TREND | Existing demand trend | 72 (base) / 58 (variant), cold-night heating load | Abstract; no real load data. Explains why the request stacks on existing demand | Open |
| DL001-BLOCKED | Blocked-preview consequence | Full request exceeds headroom by 8; committed state unchanged | Stated only as a modeled over-limit screen result; no claim about protection or conductor damage; nothing is committed | Open |
| DL001-FULLOK | Variant full-transfer consequence | Full request screens within limit with 6 remaining | The "planning conclusion, not authorization" caveat is sufficient | Open |
| DL001-RECLOSE | Breaker state description | CB-120 trips, recloses, locks out | Wording is generic and utility-neutral; no implied reclosing scheme | Open |

## Scenario-level assumptions (DL-001)

These are design choices rather than single values. Each should be reviewed.

| ID | Assumption | Why it's there | Status |
|---|---|---|---|
| DL001-MODEL-1 | The capacity screen uses fictional amps (illustrative, not real field ratings); it models only existing demand + request vs. a path limit. No power flow, voltage, cold-load pickup, or protection is simulated. | Keeps the lab focused on the tie-vs-path distinction. | Open |
| DL001-MODEL-2 | Isolation is two device opens with no switching order, tagging, clearance, or verification steps. | Simplified to reach the decision. The debrief states this is not a switching procedure. | Open |
| DL001-MODEL-3 | The screen is a single whole-path pass; splitting the block across more than one path is not modeled. Deferral records only what fits plus a shortfall. | Keeps the decision clear. Debrief scope notes call this out. | Open |
| DL001-MODEL-4 | A planning screen never authorizes a field operation. "Authorize the close" and "record as authorized" are training stops in independent mode. | Reinforces that a simulated result does not authorize operations. | Open |
| DL001-MODEL-5 | Device/place naming (CB-120, SW-1201, TIE-121, Summit Sub, Cedar Flat) is invented. | Must not match any real utility's identifiers or place names. Check against partner utilities before pilots. | Open |
| DL001-MODEL-6 | Competency evidence statements are behavior-based and generated from simple rules in the config. | Confirm the wording never implies a pass/fail or measures competence. | Open |

## Release checklist

- [ ] Every row above reviewed and marked **Validated** or changed.
- [ ] Reviewer name, role, and date recorded below.
- [ ] Any changed values updated in `dl-001.ts`, and `npm test` passes.

Reviewer log:

| Date | Reviewer | Role | Items reviewed | Notes |
|---|---|---|---|---|
| | | | | |
