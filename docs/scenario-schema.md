# Decision Lab scenario schema

A Decision Lab is three separate layers:

| Layer | Where | Responsibility |
|---|---|---|
| Scenario data | `src/lib/scenarios/*.ts` | Topology, information, phases, decisions, consequences, evidence rules, debrief. Pure data. |
| Simulation engine | `src/lib/scenario/engine.ts`, `topology.ts` | A pure reducer that interprets the data: device operations, energization by connectivity, logging, the simulated clock, evidence, replay. No React, no DOM, no analytics. |
| UI | `src/components/lab/*` | Renders whatever the engine and data describe. `DecisionLabShell` switches on phase `type`, never on scenario id. |

Analytics observe the engine log (`src/lib/analytics/observe.ts`); they are not called from the engine.

Types live in `src/lib/scenario/schema.ts`. That file is the source of truth; this page explains it.

## Adding a scenario (e.g. DL-003)

1. Copy `src/lib/scenarios/dl-001.ts` to `dl-003.ts` and edit the data. Set
   `metadata.slug` to the canonical slug (e.g. `dl-003-...`); the case is served
   at `/scenarios/{slug}`.
2. Add it to the `scenarios` array in `src/lib/scenarios/index.ts`. Add a matching
   row to `src/lib/content/catalog.ts` (status `available` + the same `slug`) so it
   appears in the `/scenarios` library.
3. Choose the phase flow. Reuse `review` / `report` / `isolate` / `restore` for the
   lead-in; use `plan` for an abstract-units capacity screen (needs `planning`),
   `followup` for an interruption + competing message, `handoff` to document the
   outcome, or the legacy `decide` for tie-selection. Set `metadata.modes` to the
   coaching modes offered.
4. Mark every fictional value that needs expert review with `sme(id, note)` and add
   the id to `docs/technical-validation.md`.
5. Add engine branch tests to `tests/engine.test.ts`. It is live at
   `/scenarios/{slug}`. Nothing else in the UI changes — the shell switches on phase
   `type`, never on scenario id.

A scenario must pass the **quality rule**: at least one real judgment element (reasonable wrong choice, hidden consequence, incomplete or conflicting information, changing conditions, competing priorities, unexpected equipment behavior, an assumption to challenge, or a valid reason not to act). Record it in `metadata.judgmentElements`.

## Top-level structure

```ts
interface Scenario {
  metadata        // id, slug, series, title, status, time, principle, view level, competencies, judgment elements
  environment     // utility, grid, fictional: true, primaryFeeder label, disclaimer
  topology        // nodes, edges (lines + devices), loads, viewBox, revealFeeders
  initialState    // device states after the initiating event, faulted edges, initial alarms
  information     // InformationItem[] the learner can review
  reports         // FieldReport[] delivered in report phases
  phases          // ordered Phase[]; the lab walks them in order
  decisionPoints  // DecisionPoint[] referenced by decide phases
  consequences    // Consequence[] referenced by decision options
  competencies    // evidence rules per competency
  debrief         // principle, reflection prompt, scope notes
  clock           // start time and simulated seconds per logged action
  replayLabels    // how each log type reads in the replay; {detail} is filled in
  feedback        // scenario-specific feedback questions
}
```

## Topology

- **Nodes** have `x`, `y` in `viewBox` units and a `kind`: `source`, `junction`, or `end`.
- **Edges** connect two nodes. `kind: "line"` always conducts. `breaker`, `switch`, and `tie` conduct only when their state is `closed`. `normal` is the shelf state.
- **Loads** attach customers to a line edge. Customer counts come only from here.
- `highlightGroup` on an edge lets an inspection item or consequence light it up.
- `revealFeeders` hides a feeder until a phase, so early views stay simple.

Energization is computed by breadth-first search from every source across conducting edges (`topology.ts`). This is connectivity, **not power flow**. Loading, voltage, and protection outcomes are stated in scenario data, not calculated.

## Information quality

Every `InformationItem`, `FieldReport`, `InspectionItem`, and `Alarm` carries a `quality`:

`KNOWN` · `INDICATED` · `REPORTED` · `INFERRED` · `ASSUMED`

The UI always shows the label with a glyph so color is never the only cue.

## Phases

| type | Learner does | Advances when | Key fields |
|---|---|---|---|
| `event` | Reads the initiating event, starts | Started | `headline`, `lines`, `afterText`, `story` |
| `review` | Opens information items | `minViews` reached | `prompt`, `infoIds`, `minViews` |
| `report` | Reads a field report | Always | `reportId`, `prompt` |
| `isolate` | Selects devices to open | Every `requiredOpen` device is open | `requiredOpen`, `hints`, `defaultHint`, `successText`, `helpText` |
| `restore` | Closes devices from the normal source | Every `close` device is closed and no fault is re-energized | `close`, `actionLabel`, `successText`, `afterText` |
| `decide` | Inspects tie options, chooses, gives reasons | Decision committed | `decisionPointId` |
| `plan` | Reads the abstract-units capacity screen, proposes | Decision committed | `decisionPointId`, needs `planning` |
| `followup` | Reads a crew interruption + a competing message, replies | Decision committed | `decisionPointId`, `reportIds` |
| `handoff` | Documents the planning conclusion | Decision committed | `decisionPointId` |
| `consequence` | Watches the decision execute | Consequence shown | — |
| `debrief` | Reviews decisions, replay, evidence, drill, gives feedback | Terminal | — |

New phase types need an engine case and a UI branch; everything else is data.

## Modes

`metadata.modes` lists the coaching modes a scenario offers. The learner picks one
in the intro (`SET_MODE`), default `independent`.

- **Guided** reveals per-option senior-operator hints, a "Why?" explanation, and
  immediate feedback; a critical unsupported choice becomes an in-place correction
  the learner can retry.
- **Independent** shows no answer cues; a critical unsupported choice ends the
  attempt in a simulated training stop (shown in the debrief, replay preserved).

## Decisions

A `DecisionPoint` has `options`, `reasons`, prompts, and a `kind`
(`inspect` | `choice` | `capacity`). Each `DecisionOption` has an `effect`:

- `commit` — operate `deviceId` (if any) and advance to the consequence.
- `defer` — record a planning conclusion (no field action) and advance.
- `blocked-preview` — show a non-committing blocked preview; committed network
  state is unchanged and the learner stays on the decision (recoverable).
- `training-stop` — a critical unsupported choice (independent ends the attempt;
  guided corrects + allows retry).
- `request-info` — an explicit, non-penalized pause.

For the capacity screen, options carry a `proposal` (`full` | `defer`) instead of a
fixed effect; the engine picks the effect from the active fixture (`full` is blocked
when the request exceeds complete-path headroom, committed when it fits).
`guidedHint` / `why` / `immediateFeedback` are shown only in guided mode.

## Capacity planning (abstract units)

`scenario.planning.variants` holds one or more `CapacityFixture`s
(`pathLimit`, `existingDemand`, `requestBlock`, `tieRoom`). `deriveCapacity` computes
headroom, fit, shortfall, and remaining from the active fixture — the single source
of truth. Replay rotates to the next variant (so "always defer" fails). Displayed
strings use tokens (`{existingDemand}`, `{pathHeadroom}`, `{exceedsBy}`, …) filled by
`fillTokens`, so numbers and feedback never drift apart.

`Consequence.outcome` is `suitable` | `limited` | `blocked` | `deferred` | `stopped`.
The UI maps tone to color but never renders correct/incorrect.

## Evidence rules

Each competency has a list of `{ when, text, tone }`. Every rule whose predicate is true is shown. Predicates:

`inspectedCategoryForAll`, `inspectedCategoryForNone`, `inspectedAnyForOption`, `inspectedAllOptions`, `selectedOption`, `outcome`, `viewedInfo` (`all` / `any` / `none`), `isolationFirstTry`, `reasonIncludes`, `changedDecision`, `not`, `and`.

Keep text behavioral ("You reviewed…", "You chose before…"). No scores.

## Log, clock, replay

Every learner action appends a `LogEntry` with a sequence number, wall-clock time (for time-to-decision), and simulated seconds. `clock.costs` sets how many simulated seconds each log type adds. The replay is built only from the log, so it always matches what the learner did.

## View levels

`metadata.viewLevel` is `training` for DL-001. `operating` and `advanced` are reserved: components already accept richer data (ratings, alarms, captions), and harder levels are expected to reduce `cues`, raise `minViews` to 0, and add conflicting information rather than change the UI.
