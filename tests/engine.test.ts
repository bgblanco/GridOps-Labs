/* Engine branch tests for DL-001 — The Easy Tie (capacity screen). Run: npm test */
import assert from "node:assert/strict";
import { dl001 } from "../src/lib/scenarios/dl-001";
import {
  activeFixture,
  buildReplay,
  canAdvance,
  capacityTokens,
  competencyEvidence,
  createInitialState,
  currentPhase,
  deriveCapacity,
  fillTokens,
  labReducer,
  liveSystemView,
  type LabAction,
  type LabState,
} from "../src/lib/scenario/engine";
import { SME_VALIDATION_REQUIRED, type LabMode } from "../src/lib/scenario/schema";
import { readFileSync } from "node:fs";

let t = 1_000_000;
const now = () => (t += 1000);
const run = (s: LabState, ...actions: LabAction[]) => actions.reduce((acc, a) => labReducer(dl001, acc, a), s);
const evTexts = (s: LabState) => competencyEvidence(dl001, s).flatMap((e) => e.observations.map((o) => o.text)).join("\n");

/** Walk event → review → report → isolate → restore → plan. */
function toPlan(opts: { mode?: LabMode; runCount?: number; viewNumbers?: boolean } = {}): LabState {
  let s = createInitialState(dl001, opts.runCount ?? 0);
  if (opts.mode) s = run(s, { type: "SET_MODE", mode: opts.mode, now: now() });
  s = run(s, { type: "START", now: now() });
  assert.equal(s.mode, opts.mode ?? "independent");
  s = run(s, { type: "NEXT", now: now() }); // review
  assert.equal(currentPhase(dl001, s).type, "review");
  assert.equal(canAdvance(dl001, s), false, "review needs a view first");
  if (opts.viewNumbers !== false) s = run(s, { type: "VIEW_INFO", infoId: "info-limit", now: now() }, { type: "VIEW_INFO", infoId: "info-demand", now: now() });
  else s = run(s, { type: "VIEW_INFO", infoId: "info-breaker", now: now() });
  s = run(s, { type: "NEXT", now: now() }); // report
  assert.equal(currentPhase(dl001, s).type, "report");
  s = run(s, { type: "NEXT", now: now() }); // isolate
  assert.equal(currentPhase(dl001, s).type, "isolate");
  s = run(s, { type: "SELECT_DEVICE", deviceId: "SW-1201", now: now() }, { type: "SELECT_DEVICE", deviceId: "SW-1202", now: now() });
  assert.equal(canAdvance(dl001, s), true, "both isolation devices open");
  s = run(s, { type: "NEXT", now: now() }); // restore
  assert.equal(currentPhase(dl001, s).type, "restore");
  s = run(s, { type: "RESTORE_NORMAL", now: now() });
  assert.equal(liveSystemView(dl001, s).customersInterrupted, 1600, "section 1 restored from normal source");
  s = run(s, { type: "NEXT", now: now() }); // plan
  assert.equal(currentPhase(dl001, s).type, "plan");
  return s;
}

const choose = (s: LabState, optionId: string, reasonIds: string[] = []): LabState =>
  run(s, { type: "CHOOSE_OPTION", optionId, now: now() }, { type: "SET_REASONS", reasonIds, now: now() }, { type: "SUBMIT_DECISION", now: now() });

// Capacity math — the single source of truth.
{
  const base = dl001.planning!.variants.find((v) => v.id === "base")!;
  const d = deriveCapacity(base);
  assert.equal(d.pathHeadroom, 28, "100 - 72");
  assert.equal(d.fits, false, "36 request exceeds 28 headroom");
  assert.equal(d.exceedsBy, 8, "36 - 28");
  assert.equal(d.remaining, 0);
  assert.equal(d.tieLooksAvailable, true, "36 <= 50 tie room — the trap");

  const variant = dl001.planning!.variants.find((v) => v.id === "lighter")!;
  const dv = deriveCapacity(variant);
  assert.equal(dv.pathHeadroom, 42, "100 - 58");
  assert.equal(dv.fits, true, "36 <= 42");
  assert.equal(dv.remaining, 6, "42 - 36 — passes with 6 remaining");
  assert.equal(dv.exceedsBy, 0);
  console.log("✓ capacity math (base 28/exceeds 8; variant 42/remaining 6)");
}

// Blocked preview is non-committing and recoverable → defer forward.
{
  let s = toPlan({ mode: "independent" });
  assert.equal(activeFixture(dl001, s)!.id, "base");
  s = choose(s, "opt-full", ["tie-has-room"]);
  assert.ok(s.blockedPreview, "full block shows a blocked preview");
  assert.equal(s.blockedPreview!.consequenceId, "cons-full-blocked");
  assert.equal(s.sawBlockedPreview, true);
  assert.equal(s.devices["TIE-121"], "open", "committed network state unchanged — tie still open");
  assert.equal(s.decisions["dp-capacity"], undefined, "nothing committed");
  assert.equal(canAdvance(dl001, s), false, "cannot advance on a blocked preview");
  assert.equal(currentPhase(dl001, s).type, "plan", "still on the capacity screen");

  // Recover: defer the full request.
  s = choose(s, "opt-defer", ["path-headroom"]);
  assert.equal(s.blockedPreview, undefined, "re-choosing clears the blocked preview");
  assert.ok(s.decisions["dp-capacity"], "defer committed");
  assert.equal(s.decisions["dp-capacity"].effect, "defer");
  assert.equal(currentPhase(dl001, s).type, "followup", "advanced to the crew follow-up");
  console.log("✓ blocked preview is non-committing and recoverable → defer");
}

// Full happy path on base data: defer → acknowledge crew → record handoff → debrief.
{
  let s = toPlan({ mode: "independent" });
  s = choose(s, "opt-defer", ["path-headroom"]);
  assert.equal(currentPhase(dl001, s).type, "followup");
  // The interruption + a competing routine message are delivered.
  const radios = s.log.filter((e) => e.type === "fieldReportReceived").map((e) => e.ref);
  assert.ok(radios.includes("rpt-crew-followup") && radios.includes("rpt-routine"), "follow-up + competing message delivered");
  s = choose(s, "opt-hold", []); // reasonsOptional
  assert.ok(s.decisions["dp-followup"], "acknowledge committed without a forced reason");
  assert.equal(currentPhase(dl001, s).type, "handoff");
  s = choose(s, "opt-record-defer", ["planning-only"]);
  assert.equal(currentPhase(dl001, s).type, "debrief");
  s = run(s, { type: "COMPLETE", now: now() });
  assert.ok(s.completed);

  const texts = evTexts(s);
  assert.match(texts, /deferred a request the model would not pass/);
  assert.match(texts, /acknowledged the crew and stayed on the Feeder 120 decision/);
  assert.match(texts, /planning conclusion for the next operator/);
  assert.match(texts, /modeled path limit and the existing demand before screening/);
  const replay = buildReplay(dl001, s);
  assert.equal(replay[0].time, "02:37");
  assert.ok(replay.some((r) => r.label.startsWith("Deferred the full request")));
  assert.ok(replay.some((r) => r.label.startsWith("Handoff recorded")));
  console.log("✓ base happy path: defer → hold → record → debrief");
}

// Replay variant: demand 58 → full block fits, so "always defer" is wrong.
{
  let s = toPlan({ mode: "independent", runCount: 1 });
  assert.equal(activeFixture(dl001, s)!.id, "lighter");
  s = choose(s, "opt-full", ["within-limit"]);
  assert.equal(s.blockedPreview, undefined, "full block fits on the variant — not blocked");
  assert.equal(s.decisions["dp-capacity"].effect, "commit");
  assert.equal(s.consequenceId, "cons-full-ok");
  assert.equal(currentPhase(dl001, s).type, "followup");
  const texts = evTexts(s);
  assert.match(texts, /full block screened within the limit/);

  // And deferring on the variant is flagged as more cautious than the data required.
  let d = toPlan({ mode: "independent", runCount: 1 });
  d = choose(d, "opt-defer", ["path-headroom"]);
  assert.match(evTexts(d), /more cautious than the numbers required/);
  console.log("✓ replay variant: full fits (6 remaining); 'always defer' flagged");
}

// Independent: a critical unsupported choice ends the attempt in a training stop.
{
  let s = toPlan({ mode: "independent" });
  s = choose(s, "opt-authorize", ["crew-ready"]);
  assert.ok(s.trainingStop, "authorizing a field close is a training stop in independent mode");
  assert.equal(s.trainingStop!.consequenceId, "cons-stop-authorize");
  assert.equal(currentPhase(dl001, s).type, "debrief", "jumps straight to the debrief");
  assert.equal(s.devices["TIE-121"], "open", "no field state changed");
  assert.match(evTexts(s), /critical unsupported action ended the attempt/);
  // Not silently auto-corrected: the attempt is over, replay available.
  s = run(s, { type: "COMPLETE", now: now() });
  assert.ok(buildReplay(dl001, s).some((r) => r.label.startsWith("Training stop")));
  console.log("✓ independent training stop (authorize close) → debrief");
}

// Guided: the same unsupported choice becomes an in-place correction with retry.
{
  let s = toPlan({ mode: "guided" });
  s = choose(s, "opt-authorize", ["crew-ready"]);
  assert.equal(s.trainingStop, undefined, "guided does not end the attempt");
  assert.equal(s.corrections, 1, "counted as a correction");
  assert.equal(s.notice?.tone, "caution");
  assert.equal(s.draft.optionId, undefined, "selection cleared for a retry");
  assert.equal(currentPhase(dl001, s).type, "plan", "still on the decision to retry");
  // Retry with the supported path.
  s = choose(s, "opt-defer", ["path-headroom"]);
  assert.ok(s.decisions["dp-capacity"]);
  assert.equal(currentPhase(dl001, s).type, "followup");
  console.log("✓ guided correction + retry at the decision where the learner struggled");
}

// Request-info is a non-penalized pause: no commit, stays on the screen.
{
  let s = toPlan({ mode: "independent" });
  s = run(s, { type: "CHOOSE_OPTION", optionId: "opt-info", now: now() }, { type: "SUBMIT_DECISION", now: now() });
  assert.equal(s.infoRequested, true);
  assert.equal(s.decisions["dp-capacity"], undefined, "requesting info commits nothing");
  assert.equal(currentPhase(dl001, s).type, "plan");
  assert.match(evTexts(s), /justified, unpenalized pause/);
  // Still free to proceed afterward.
  s = choose(s, "opt-defer", ["need-more"]);
  assert.equal(currentPhase(dl001, s).type, "followup");
  console.log("✓ request-info pause (no commit, not penalized, way forward preserved)");
}

// Duplicate clicks / double submission are ignored.
{
  let s = toPlan({ mode: "independent" });
  const sameChoice = run(s, { type: "CHOOSE_OPTION", optionId: "opt-defer", now: now() });
  const sameTwice = run(sameChoice, { type: "CHOOSE_OPTION", optionId: "opt-defer", now: now() });
  assert.equal(sameChoice.log.length, sameTwice.log.length, "re-choosing the same option is a no-op");
  let committed = choose(s, "opt-defer", ["path-headroom"]);
  const logLen = committed.log.length;
  committed = run(committed, { type: "SUBMIT_DECISION", now: now() }, { type: "SUBMIT_DECISION", now: now() });
  assert.equal(committed.log.length, logLen, "double submit after commit is ignored");
  console.log("✓ duplicate clicks and double submission ignored");
}

// State isolation: RESET rotates the variant; separate sessions never share state.
{
  const a = toPlan({ mode: "independent", runCount: 0 });
  const reset = run(a, { type: "RESET" });
  assert.equal(reset.runCount, 1, "reset rotates to the next variant");
  assert.equal(reset.fixtureId, "lighter");
  assert.equal(reset.decisions["dp-capacity"], undefined, "a replayed session carries no prior decision");
  assert.deepEqual(reset, createInitialState(dl001, 1));
  // The original state object is untouched (pure reducer).
  assert.equal(a.fixtureId, "base");
  assert.equal(a.runCount, 0);
  console.log("✓ state isolation + variant rotation on reset");
}

// Every decision has a committed way forward (no dead ends) in both modes.
{
  for (const mode of ["guided", "independent"] as LabMode[]) {
    for (const opt of ["opt-defer", "opt-info"]) {
      let s = toPlan({ mode });
      s = opt === "opt-info"
        ? run(s, { type: "CHOOSE_OPTION", optionId: opt, now: now() }, { type: "SUBMIT_DECISION", now: now() })
        : choose(s, opt, ["path-headroom"]);
      if (opt === "opt-info") s = choose(s, "opt-defer", ["path-headroom"]);
      assert.equal(currentPhase(dl001, s).type, "followup", `${mode}/${opt} reaches follow-up`);
      s = choose(s, "opt-ask", []);
      s = choose(s, "opt-record-defer", ["planning-only"]);
      assert.equal(currentPhase(dl001, s).type, "debrief", `${mode}/${opt} reaches debrief`);
    }
  }
  console.log("✓ every reachable decision state has a valid way forward");
}

// No unfilled {tokens} leak into the replay or the info values the UI renders.
{
  let s = toPlan({ mode: "independent" });
  s = choose(s, "opt-full", ["tie-has-room"]); // logs the full-block option label (has {requestBlock})
  s = choose(s, "opt-defer", ["path-headroom"]);
  s = choose(s, "opt-hold", []);
  s = choose(s, "opt-record-defer", ["planning-only"]);
  const replayText = buildReplay(dl001, s).map((r) => `${r.label} ${r.detail ?? ""}`).join("\n");
  assert.doesNotMatch(replayText, /\{[a-zA-Z]+\}/, "replay must not show unfilled tokens");
  // Info values the Assess step renders must resolve against the active fixture.
  const tokens = capacityTokens(dl001, s)!;
  for (const item of dl001.information) {
    const filled = fillTokens(item.value ?? "", tokens) + " " + fillTokens(item.body, tokens);
    assert.doesNotMatch(filled, /\{[a-zA-Z]+\}/, `info ${item.id} must not show unfilled tokens`);
  }
  assert.equal(tokens.existingDemand, "72", "base demand fills to 72");
  console.log("✓ no unfilled {tokens} in replay or info values");
}

// Every SME flag is documented.
{
  const ids = new Set<string>();
  JSON.stringify(dl001, (_k, v) => {
    if (v && typeof v === "object" && v.status === SME_VALIDATION_REQUIRED) ids.add(v.id);
    return v;
  });
  const doc = readFileSync(new URL("../docs/technical-validation.md", import.meta.url), "utf8");
  const missing = [...ids].filter((id) => !doc.includes(id));
  assert.deepEqual(missing, [], `SME items missing from docs: ${missing.join(", ")}`);
  console.log(`✓ ${ids.size} SME validation items documented`);
}

console.log("\nAll DL-001 engine tests passed.");
