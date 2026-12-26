"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import Link from "next/link";
import type { LabMode, Scenario } from "@/lib/scenario/schema";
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
  formatSimClock,
  getConsequence,
  getDecisionPoint,
  inspectionCoverage,
  labReducer,
  lastChangedDevices,
  liveSystemView,
  meaningfulChangeSeq,
  objectiveForPhase,
  systemChanges,
  type LabAction,
} from "@/lib/scenario/engine";
import { trackLogEntries } from "@/lib/analytics/observe";
import { track } from "@/lib/analytics/tracker";
import { OneLineCanvas } from "./oneline/OneLineCanvas";
import { SystemStatePanel } from "./SystemStatePanel";
import { CurrentObjective } from "./CurrentObjective";
import { LabProgress } from "./LabProgress";
import { SystemChangeLog } from "./SystemChangeLog";
import { StateChangeAnnouncement } from "./StateChangeAnnouncement";
import { BeforeCurrentToggle, type GridSnapshot } from "./BeforeCurrentToggle";
import { InformationCard } from "./InformationCard";
import { FieldReportCard } from "./FieldReportCard";
import { AlarmCard } from "./AlarmCard";
import { DecisionPanel } from "./DecisionPanel";
import { ChoicePanel, CapacityReadout, BlockedPreviewCard } from "./CaseDecision";
import { ConsequencePanel } from "./ConsequencePanel";
import { DebriefPanel } from "./DebriefPanel";
import { ReplayTimeline } from "./ReplayTimeline";
import { CompetencyEvidence } from "./CompetencyEvidence";
import { FeedbackForm } from "./FeedbackForm";
import { EarlyAccessForm } from "./EarlyAccessForm";
import { InfoQualityLegend } from "./InfoQuality";

function useLab(scenario: Scenario) {
  const reducer = useCallback((s: ReturnType<typeof createInitialState>, a: LabAction) => labReducer(scenario, s, a), [scenario]);
  const [state, dispatch] = useReducer(reducer, scenario, createInitialState);
  const tracked = useRef(0);
  useEffect(() => {
    if (state.log.length < tracked.current) tracked.current = 0; // reset
    const fresh = state.log.slice(tracked.current);
    if (fresh.length) trackLogEntries(fresh, scenario.metadata.id);
    tracked.current = state.log.length;
  }, [state.log, scenario.metadata.id]);
  return [state, dispatch] as const;
}

const fmtDuration = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
};

export function DecisionLabShell({ scenario, headingLevel = 2 }: { scenario: Scenario; headingLevel?: 2 | 3 }) {
  const [state, dispatch] = useLab(scenario);
  const [lockoutShown, setLockoutShown] = useState(false);
  const [highlight, setHighlight] = useState<string[]>([]);
  const [inspectPath, setInspectPath] = useState<string | undefined>();
  const [changedIds, setChangedIds] = useState<string[]>([]);
  const [mapOpen, setMapOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [hoverInfoId, setHoverInfoId] = useState<string | undefined>();
  const [beforeSnapshot, setBeforeSnapshot] = useState<GridSnapshot | null>(null);
  const phase = currentPhase(scenario, state);
  const view = liveSystemView(scenario, state);
  const panelRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const prevChangeSeq = useRef(0);
  const beforeRef = useRef<GridSnapshot | null>(null);
  if (beforeRef.current === null) {
    beforeRef.current = { devices: { ...scenario.initialState.devices }, faultedEdges: [...scenario.initialState.faultedEdges], time: scenario.clock.start };
  }
  const now = () => Date.now();
  const H = headingLevel === 2 ? "h2" : "h3";
  const { metadata: meta, environment: env } = scenario;

  // Event animation: energized → interrupted
  useEffect(() => {
    if (!state.started) {
      setLockoutShown(false);
      return;
    }
    const t = window.setTimeout(() => setLockoutShown(true), 1400);
    return () => window.clearTimeout(t);
  }, [state.started]);

  // Keep the active panel in view on small screens when the phase changes
  const lastPhase = useRef(state.phaseIndex);
  useEffect(() => {
    if (lastPhase.current !== state.phaseIndex && state.phaseIndex > 0) {
      const el = phase.type === "debrief" ? shellRef.current : panelRef.current;
      const rect = el?.getBoundingClientRect();
      if (rect && (rect.top < 0 || rect.top > window.innerHeight * 0.7)) el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    lastPhase.current = state.phaseIndex;
  }, [state.phaseIndex, phase.type]);

  useEffect(() => {
    if (phase.type === "debrief" && !state.completed) dispatch({ type: "COMPLETE", now: Date.now() });
  }, [phase.type, state.completed, dispatch]);

  // Change focus: when the learner causes a meaningful electrical change, snapshot the
  // prior state (for Before/Current), ring the changed devices for ~1s, and on mobile
  // bring the map into view. Info views/selections do not trigger this.
  const changeSeq = meaningfulChangeSeq(state);
  useEffect(() => {
    if (!changeSeq || changeSeq === prevChangeSeq.current) return;
    setBeforeSnapshot(beforeRef.current);
    beforeRef.current = { devices: { ...state.devices }, faultedEdges: [...state.faultedEdges], time: formatSimClock(scenario.clock.start, state.sim) };
    // The executed restoration tie closes via the decision (not a deviceOperated log entry),
    // so ring it explicitly; otherwise ring the last operated device.
    const submittedDevice = state.submitted
      ? scenario.decisionPoints.flatMap((d) => d.options).find((o) => o.id === state.submitted!.optionId)?.deviceId
      : undefined;
    setChangedIds(submittedDevice ? [submittedDevice] : lastChangedDevices(state));
    setMapOpen(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) mapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    prevChangeSeq.current = changeSeq;
    const t = window.setTimeout(() => setChangedIds([]), 1000);
    return () => window.clearTimeout(t);
  }, [changeSeq, scenario, state]);

  const consequence = getConsequence(scenario, state.consequenceId);
  const objective = objectiveForPhase(scenario, state);
  const changeRows = useMemo(() => systemChanges(scenario, state), [scenario, state]);
  const progressSteps = useMemo(() => scenario.phases.map((p) => p.step), [scenario.phases]);

  // What the one-line should show right now
  const preEvent = phase.type === "event" && !lockoutShown;
  const devices = preEvent ? { ...state.devices, ...Object.fromEntries(scenario.topology.edges.filter((e) => e.normal).map((e) => [e.id, e.normal!])) } : state.devices;
  const faulted = preEvent ? [] : state.faultedEdges;
  const phaseIdx = state.phaseIndex;
  const reportIdx = scenario.phases.findIndex((p) => p.type === "report");
  const showFault = reportIdx >= 0 && phaseIdx >= reportIdx;
  const hideFeeders = (scenario.topology.revealFeeders ?? [])
    .filter((r) => phaseIdx < scenario.phases.findIndex((p) => p.id === r.atPhase))
    .map((r) => r.feeder);
  const allDecisionOptions = scenario.decisionPoints.flatMap((d) => d.options);
  const allReasons = scenario.decisionPoints.flatMap((d) => d.reasons);
  const chosenOption = allDecisionOptions.find((o) => o.id === state.submitted?.optionId);
  const selectable =
    phase.type === "isolate"
      ? scenario.topology.edges.filter((e) => e.kind !== "line" && !hideFeeders.includes(e.feeder)).map((e) => e.id).filter((id) => state.devices[id] !== "open" || !phase.requiredOpen.includes(id))
      : phase.type === "restore" && !canAdvance(scenario, state)
        ? phase.close
        : [];
  const emphDevice = phase.type === "decide" && state.draft.optionId ? getDecisionPoint(scenario, phase.decisionPointId).options.find((o) => o.id === state.draft.optionId)?.deviceId : undefined;
  const tokens = capacityTokens(scenario, state);
  // Assess step: light the circuit element the hovered/opened evidence card points at,
  // falling back to the most recently opened card so the focus persists on touch.
  const activeInfoId = phase.type === "review" ? hoverInfoId ?? state.viewedInfo[state.viewedInfo.length - 1] : undefined;
  const reviewHl = activeInfoId ? scenario.information.find((i) => i.id === activeInfoId)?.highlight : undefined;
  const emphasized = phase.type === "review" ? reviewHl?.devices ?? [] : emphDevice ? [emphDevice] : [];
  // In a decision phase, light the circuit the selected option concerns so the
  // learner's eye goes to the section under discussion.
  const activeDecisionPoint =
    phase.type === "plan" || phase.type === "followup" || phase.type === "handoff"
      ? getDecisionPoint(scenario, phase.decisionPointId)
      : undefined;
  const selectedOptionPath = activeDecisionPoint?.options.find((o) => o.id === state.draft.optionId)?.pathGroup;
  // When a selection lights a circuit, make sure the map is visible (mobile collapses it).
  useEffect(() => {
    if (selectedOptionPath) setMapOpen(true);
  }, [selectedOptionPath]);

  // Close the expanded diagram on Escape.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        setZoom(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);
  const highlightGroups =
    phase.type === "consequence" || phase.type === "debrief"
      ? consequence?.highlightGroups ?? []
      : phase.type === "decide"
        ? highlight
        : phase.type === "review"
          ? reviewHl?.highlightGroup ? [reviewHl.highlightGroup] : []
          : phase.type === "plan" || phase.type === "followup" || phase.type === "handoff"
            ? ["alt-path"]
            : [];

  const feederStatus = preEvent
    ? { text: "Energized", tone: "live" as const }
    : view.customersInterrupted >= scenario.initialState.customersInterrupted
      ? { text: "Locked out", tone: "fault" as const }
      : consequence
        ? { text: "Abnormal config", tone: "mixed" as const }
        : { text: "Partly restored", tone: "mixed" as const };

  const onSelectDevice = (id: string) => {
    if (phase.type === "isolate") dispatch({ type: "SELECT_DEVICE", deviceId: id, now: now() });
    if (phase.type === "restore") dispatch({ type: "RESTORE_NORMAL", now: now() });
  };

  const advance = () => dispatch({ type: "NEXT", now: now() });
  const reset = () => {
    setHighlight([]);
    setInspectPath(undefined);
    setChangedIds([]);
    setBeforeSnapshot(null);
    setMapOpen(true);
    prevChangeSeq.current = 0;
    beforeRef.current = { devices: { ...scenario.initialState.devices }, faultedEdges: [...scenario.initialState.faultedEdges], time: scenario.clock.start };
    dispatch({ type: "RESET" });
    shellRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const coverage = useMemo(() => inspectionCoverage(scenario, state), [scenario, state]);

  const oneLineProps = {
    scenario,
    devices,
    faultedEdges: faulted,
    showFault,
    selectable,
    emphasized,
    changedDeviceIds: changedIds,
    highlightGroups,
    pathGroup: phase.type === "review" ? reviewHl?.pathGroup : phase.type === "decide" ? inspectPath : selectedOptionPath,
    onSelectDevice,
    hideFeeders,
    title: `${env.grid} one-line, ${env.primaryFeeder}. ${view.customersInterrupted.toLocaleString("en-US")} customers interrupted.`,
    description:
      "Fictional training one-line. Solid teal lines are energized; dashed lines are de-energized. Open devices show OPEN; the blue outline marks the circuit under discussion.",
  };
  const liveMap = (
    <div className="diagram-scroll">
      <OneLineCanvas {...oneLineProps} />
    </div>
  );
  const diagramOverlay = expanded ? (
    <div role="dialog" aria-modal="true" aria-label={`${env.grid} one-line, ${env.primaryFeeder} — expanded`} className="fixed inset-0 z-50 flex flex-col bg-[color-mix(in_srgb,#05090d_93%,transparent)] p-3 sm:p-6">
      <div className="flex items-center justify-between gap-3 text-desk-ink">
        <p className="nameplate text-[0.72rem] text-[var(--accent)]">
          {env.grid} <span className="text-desk-rule">•</span> {env.primaryFeeder} <span className="text-desk-rule">•</span> {view.customersInterrupted.toLocaleString("en-US")} out
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))} disabled={zoom <= 1} aria-label="Zoom out" className="btn btn-desk min-h-[44px] min-w-[44px] px-3 text-lg">−</button>
          <span className="mono w-14 text-center text-xs text-desk-muted">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} disabled={zoom >= 3} aria-label="Zoom in" className="btn btn-desk min-h-[44px] min-w-[44px] px-3 text-lg">+</button>
          <button type="button" onClick={() => { setExpanded(false); setZoom(1); }} className="btn btn-primary min-h-[44px] px-4">Close ✕</button>
        </div>
      </div>
      <div className="mt-3 flex-1 overflow-auto rounded-[4px] border border-desk-rule bg-desk-2 p-2" style={{ WebkitOverflowScrolling: "touch" }}>
        <div className="mx-auto min-w-full" style={{ width: `${zoom * 100}%` }}>
          <OneLineCanvas {...oneLineProps} />
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-desk-muted">Scroll to pan · − / + to zoom · Esc to close</p>
    </div>
  ) : null;
  const mapNode =
    beforeSnapshot && phase.type !== "event" ? (
      <BeforeCurrentToggle
        scenario={scenario}
        before={beforeSnapshot}
        currentTime={formatSimClock(scenario.clock.start, state.sim)}
        showFault={showFault}
        hideFeeders={hideFeeders}
        onView={() => track("beforeCurrentViewed", { phase: phase.id }, meta.id)}
      >
        {liveMap}
      </BeforeCurrentToggle>
    ) : (
      liveMap
    );

  return (
    <section ref={shellRef} className="on-desk scroll-mt-20 overflow-hidden rounded-[4px] border border-desk-rule bg-desk-2 text-desk-ink" aria-label={`${meta.series}: ${meta.id} ${meta.title}`}>
      {/* Header bar */}
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-desk-rule bg-desk px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="nameplate text-[0.7rem] text-[var(--accent)]">{meta.series}</p>
          <H className="font-display text-lg font-semibold text-desk-ink sm:text-xl">
            {meta.id} — {meta.title}
          </H>
          {state.started && (
            <p className="nameplate mt-1 text-[0.66rem] text-desk-muted">
              {env.grid} <span className="text-desk-rule">•</span> {env.primaryFeeder} <span className="text-desk-rule">•</span>{" "}
              <span className="mono tracking-normal text-desk-ink">{formatSimClock(scenario.clock.start, state.sim)}</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-desk-muted">
            <span className="nameplate text-[0.7rem]">Public beta</span>
          </span>
          {state.started && (
            <button type="button" onClick={reset} className="btn btn-desk min-h-[40px] px-3 text-sm">
              Restart
            </button>
          )}
        </div>
      </header>

      {/* Expanded, zoomable one-line overlay */}
      {diagramOverlay}

      {/* Progress rail */}
      <LabProgress steps={progressSteps} currentIndex={phaseIdx} />

      {/* Intro (event phase, not started) */}
      {phase.type === "event" && !state.started && (
        <div className="grid gap-6 p-4 sm:p-6">
          {env.heroImage && (
            <figure className="overflow-hidden rounded-[3px] border border-desk-rule">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={env.heroImage} alt={env.heroImageAlt ?? `${env.grid} — ${phase.headline}`} width={1400} height={613} decoding="async" className="block w-full" />
            </figure>
          )}
          <div>
            <p className="nameplate text-desk-muted">{env.utility}</p>
            <p className="mono mt-2 text-5xl text-desk-ink sm:text-6xl">{scenario.clock.start}</p>
            <p className="mt-2 font-display text-3xl font-bold uppercase tracking-[0.03em] text-[var(--fault)]">{phase.headline}</p>
            <div className="mt-4 grid gap-1 text-desk-muted">
              {phase.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
            <p className="mt-5 text-sm text-desk-muted">
              {meta.estimatedMinutes[0]}–{meta.estimatedMinutes[1]} minutes · No account needed · Fictional system
            </p>
            {(meta.modes?.length ?? 0) > 0 && (
              <fieldset className="mt-6">
                <legend className="nameplate text-desk-muted">Choose how you want to practice</legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {([
                    { id: "guided" as LabMode, title: "Guided", blurb: "Senior-operator hints, “Why?” explanations, immediate feedback, and a retry where you struggle." },
                    { id: "independent" as LabMode, title: "Independent", blurb: "No answer cues. Interruptions and consequences. A critical unsupported choice can stop the attempt." },
                  ])
                    .filter((m) => (meta.modes ?? ["guided", "independent"]).includes(m.id))
                    .map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={state.mode === m.id}
                        onClick={() => dispatch({ type: "SET_MODE", mode: m.id, now: now() })}
                        className={`min-h-[44px] rounded-[3px] border p-3 text-left transition-colors ${state.mode === m.id ? "border-[var(--accent)] bg-desk-3" : "border-desk-rule bg-desk"}`}
                      >
                        <span className="block font-display text-base font-semibold text-desk-ink">{m.title}</span>
                        <span className="mt-1 block text-sm leading-snug text-desk-muted">{m.blurb}</span>
                      </button>
                    ))}
                </div>
              </fieldset>
            )}
            <button
              type="button"
              className="btn btn-primary mt-4"
              disabled={(meta.modes?.length ?? 0) > 0 && !state.mode}
              onClick={() => dispatch({ type: "START", now: now() })}
            >
              Take the desk
            </button>
            {(meta.modes?.length ?? 0) > 0 && !state.mode && <p className="mt-2 text-sm text-desk-muted">Pick a mode to begin.</p>}
          </div>
        </div>
      )}

      {/* Live desk */}
      {state.started && (
        <>
          <div className={phase.type === "debrief" ? "" : "lg:grid lg:grid-cols-[minmax(340px,1.02fr)_1fr] lg:items-start"}>
            {phase.type !== "debrief" && (
              <div className="border-b border-desk-rule lg:sticky lg:top-16 lg:self-start lg:border-b-0 lg:border-r">
                <CurrentObjective objective={objective} className="border-b border-desk-rule" />
                <SystemStatePanel feederLabel={env.primaryFeeder} clock={formatSimClock(scenario.clock.start, state.sim)} customersOut={preEvent ? 0 : view.customersInterrupted} feederStatus={feederStatus.text} statusTone={feederStatus.tone} />
                <div className="border-b border-desk-rule px-4 py-2 sm:px-5">
                  <StateChangeAnnouncement message={state.notice?.text} tone={state.notice?.tone} />
                </div>
                <div ref={mapRef} className="scroll-mt-16">
                  {/* Persistent one-line header: title + expand on every size; show/hide on mobile. */}
                  <div className="flex w-full items-center justify-between gap-2 border-b border-desk-rule px-4 py-2">
                    <span className="nameplate text-[0.66rem] text-desk-muted">System one-line</span>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        aria-haspopup="dialog"
                        className="mono inline-flex min-h-[32px] items-center gap-1 text-xs text-[var(--accent)] hover:underline"
                      >
                        Expand ⤢
                      </button>
                      <button
                        type="button"
                        onClick={() => setMapOpen((v) => !v)}
                        aria-expanded={mapOpen}
                        className="mono text-xs text-desk-muted lg:hidden"
                      >
                        {mapOpen ? "Hide ▴" : "Show ▾"}
                      </button>
                    </div>
                  </div>
                  <div className={`${mapOpen ? "block" : "hidden"} lg:block`}>{mapNode}</div>
                </div>
              </div>
            )}

          <div ref={panelRef} className="min-w-0 scroll-mt-20 p-4 sm:p-6">

            {phase.type === "event" && (
              <div className="grid gap-4">
                {lockoutShown ? (
                  <>
                    {scenario.initialState.alarms.map((a) => (
                      <AlarmCard key={a.id} alarm={a} fresh />
                    ))}
                    <p className="max-w-[60ch] text-desk-muted">{phase.afterText}</p>
                    <div>
                      <button type="button" className="btn btn-primary" onClick={advance}>
                        Begin assessment
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-desk-muted" aria-live="polite">
                    {env.primaryFeeder} in normal configuration…
                  </p>
                )}
              </div>
            )}

            {phase.type === "review" && (
              <div className="grid gap-5">
                <div>
                  <h3 className="font-display text-2xl font-semibold">{phase.prompt}</h3>
                  <p className="mt-1 text-sm text-desk-muted">Open as many as you like. Each one is labeled with where the information comes from.</p>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  {phase.infoIds.map((id) => {
                    const item = scenario.information.find((i) => i.id === id)!;
                    return <InformationCard key={id} item={item} open={state.viewedInfo.includes(id)} tokens={tokens} onFocusItem={setHoverInfoId} onOpen={(infoId) => dispatch({ type: "VIEW_INFO", infoId, now: now() })} />;
                  })}
                </div>
                <details className="rounded-[3px] border border-desk-rule bg-desk px-4 py-3 text-sm">
                  <summary className="cursor-pointer font-display font-semibold">How GridOps labels information</summary>
                  <div className="mt-3">
                    <InfoQualityLegend />
                  </div>
                </details>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className="btn btn-primary" disabled={!canAdvance(scenario, state)} onClick={advance}>
                    Continue
                  </button>
                  {!canAdvance(scenario, state) && <span className="text-sm text-desk-muted">Review at least one item to continue.</span>}
                </div>
              </div>
            )}

            {phase.type === "report" && (
              <div className="grid gap-5">
                <h3 className="font-display text-2xl font-semibold">{phase.prompt}</h3>
                <FieldReportCard report={scenario.reports.find((r) => r.id === phase.reportId)!} />
                <div className="flex flex-wrap gap-3">
                  <button type="button" className="btn btn-primary" onClick={advance}>
                    Isolate the fault
                  </button>
                  <button type="button" className="btn btn-desk" onClick={() => dispatch({ type: "BACK", now: now() })}>
                    Back to assessment
                  </button>
                </div>
              </div>
            )}

            {phase.type === "isolate" && (
              <div className="grid gap-4">
                <h3 className="font-display text-2xl font-semibold">{phase.prompt}</h3>
                {phase.helpText && <p className="text-sm text-desk-muted">{phase.helpText}</p>}
                <DeviceList
                  scenario={scenario}
                  ids={scenario.topology.edges.filter((e) => e.kind !== "line" && !hideFeeders.includes(e.feeder)).map((e) => e.id)}
                  devices={state.devices}
                  onSelect={onSelectDevice}
                  done={canAdvance(scenario, state)}
                />
                {canAdvance(scenario, state) && (
                  <div>
                    <button type="button" className="btn btn-primary" onClick={advance}>
                      Continue to restoration
                    </button>
                  </div>
                )}
              </div>
            )}

            {phase.type === "restore" && (
              <div className="grid gap-4">
                <h3 className="font-display text-2xl font-semibold">{phase.prompt}</h3>
                {!canAdvance(scenario, state) ? (
                  <div>
                    <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: "RESTORE_NORMAL", now: now() })}>
                      {phase.actionLabel}
                    </button>
                  </div>
                ) : (
                  <div className="rise-in grid gap-4">
                    <dl className="grid max-w-md grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-desk-rule bg-desk-rule">
                      <div className="bg-desk p-3">
                        <dt className="nameplate text-[0.68rem] text-desk-muted">Source side</dt>
                        <dd className="font-display text-lg font-semibold text-[var(--live)]">Restored</dd>
                      </div>
                      <div className="bg-desk p-3">
                        <dt className="nameplate text-[0.68rem] text-desk-muted">Still interrupted</dt>
                        <dd className="mono text-lg">{view.customersInterrupted.toLocaleString("en-US")}</dd>
                      </div>
                    </dl>
                    {phase.afterText && <p className="max-w-[62ch] text-desk-muted">{phase.afterText}</p>}
                    <div>
                      <button type="button" className="btn btn-primary" onClick={advance}>
                        Review alternate sources
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {phase.type === "decide" && (
              <DecisionPanel
                point={getDecisionPoint(scenario, phase.decisionPointId)}
                inspected={state.inspected}
                draft={state.draft}
                activePath={inspectPath}
                onInspectOption={(optionId) => {
                  const option = getDecisionPoint(scenario, phase.decisionPointId).options.find((o) => o.id === optionId);
                  setInspectPath(option?.pathGroup);
                  if (option?.pathGroup) track("tieInspectionOpened", { ref: optionId, phase: phase.id }, meta.id);
                }}
                onInspect={(optionId, category) => {
                  dispatch({ type: "INSPECT", optionId, category, now: now() });
                  const option = getDecisionPoint(scenario, phase.decisionPointId).options.find((o) => o.id === optionId);
                  const item = option?.inspection.find((i) => i.category === category);
                  setHighlight(item?.highlightGroup ? [item.highlightGroup] : []);
                  setInspectPath(option?.pathGroup);
                  track("pathInspected", { ref: `${optionId}:${category}`, phase: phase.id }, meta.id);
                }}
                onChoose={(optionId) => {
                  dispatch({ type: "CHOOSE_OPTION", optionId, now: now() });
                  const option = getDecisionPoint(scenario, phase.decisionPointId).options.find((o) => o.id === optionId);
                  setInspectPath(option?.pathGroup);
                }}
                onReasons={(reasonIds) => dispatch({ type: "SET_REASONS", reasonIds, now: now() })}
                onText={(text) => dispatch({ type: "SET_TEXT", text })}
                onSubmit={() => dispatch({ type: "SUBMIT_DECISION", now: now() })}
              />
            )}

            {phase.type === "plan" && (() => {
              const point = getDecisionPoint(scenario, phase.decisionPointId);
              const fx = activeFixture(scenario, state);
              const committed = Boolean(state.decisions[phase.decisionPointId]);
              const blockedCons = state.blockedPreview ? getConsequence(scenario, state.blockedPreview.consequenceId) : undefined;
              return (
                <div className="grid gap-5">
                  <div>
                    <h3 className="font-display text-2xl font-semibold">{fillTokens(phase.prompt, tokens)}</h3>
                    {point.context && <p className="mt-1 max-w-[62ch] text-sm text-desk-muted">{fillTokens(point.context, tokens)}</p>}
                  </div>
                  {fx && <CapacityReadout fixture={fx} derived={deriveCapacity(fx)} />}
                  {blockedCons && <BlockedPreviewCard consequence={blockedCons} tokens={tokens} />}
                  <ChoicePanel
                    point={point}
                    draft={state.draft}
                    mode={state.mode}
                    tokens={tokens}
                    locked={committed}
                    submitLabel="Record screen result"
                    onChoose={(id) => dispatch({ type: "CHOOSE_OPTION", optionId: id, now: now() })}
                    onReasons={(ids) => dispatch({ type: "SET_REASONS", reasonIds: ids, now: now() })}
                    onText={(t) => dispatch({ type: "SET_TEXT", text: t })}
                    onSubmit={() => dispatch({ type: "SUBMIT_DECISION", now: now() })}
                  />
                </div>
              );
            })()}

            {phase.type === "followup" && (() => {
              const point = getDecisionPoint(scenario, phase.decisionPointId);
              return (
                <div className="grid gap-5">
                  <h3 className="font-display text-2xl font-semibold">{phase.prompt}</h3>
                  <div className="grid gap-2">
                    {phase.reportIds.map((rid) => {
                      const r = scenario.reports.find((x) => x.id === rid);
                      return r ? <FieldReportCard key={rid} report={r} /> : null;
                    })}
                  </div>
                  <ChoicePanel
                    point={point}
                    draft={state.draft}
                    mode={state.mode}
                    tokens={tokens}
                    submitLabel="Reply to the crew"
                    onChoose={(id) => dispatch({ type: "CHOOSE_OPTION", optionId: id, now: now() })}
                    onReasons={(ids) => dispatch({ type: "SET_REASONS", reasonIds: ids, now: now() })}
                    onText={(t) => dispatch({ type: "SET_TEXT", text: t })}
                    onSubmit={() => dispatch({ type: "SUBMIT_DECISION", now: now() })}
                  />
                </div>
              );
            })()}

            {phase.type === "handoff" && (() => {
              const point = getDecisionPoint(scenario, phase.decisionPointId);
              return (
                <div className="grid gap-5">
                  <div>
                    <h3 className="font-display text-2xl font-semibold">{phase.prompt}</h3>
                    {point.context && <p className="mt-1 max-w-[62ch] text-sm text-desk-muted">{fillTokens(point.context, tokens)}</p>}
                  </div>
                  <ChoicePanel
                    point={point}
                    draft={state.draft}
                    mode={state.mode}
                    tokens={tokens}
                    submitLabel="Record handoff"
                    onChoose={(id) => dispatch({ type: "CHOOSE_OPTION", optionId: id, now: now() })}
                    onReasons={(ids) => dispatch({ type: "SET_REASONS", reasonIds: ids, now: now() })}
                    onText={(t) => dispatch({ type: "SET_TEXT", text: t })}
                    onSubmit={() => dispatch({ type: "SUBMIT_DECISION", now: now() })}
                  />
                </div>
              );
            })()}

            {phase.type === "consequence" && consequence && <ConsequencePanel consequence={consequence} onContinue={advance} />}

            {phase.type === "debrief" && consequence && state.submitted && (
              <div className="grid gap-10">
                {state.trainingStop && (
                  <div className="rounded-[3px] border border-[var(--fault)] bg-desk p-4 sm:p-5" style={{ boxShadow: "inset 4px 0 0 var(--fault)" }} role="status">
                    <p className="nameplate text-[var(--fault)]">Training stop · independent mode</p>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-desk-ink">{fillTokens(consequence.headline, tokens)}</h3>
                    <div className="mt-3 grid gap-2 text-[0.98rem] leading-relaxed text-desk-ink">
                      {consequence.explanation.map((p, i) => <p key={i}>{fillTokens(p, tokens)}</p>)}
                    </div>
                    <p className="mt-3 text-xs text-desk-muted">Nothing about a real system changed. Review the reasoning and run it again.</p>
                  </div>
                )}
                <DebriefPanel
                  inspected={coverage.filter((c) => c.viewed)}
                  notInspected={coverage.filter((c) => !c.viewed)}
                  selectedPath={fillTokens(chosenOption?.label ?? "—", tokens)}
                  reasons={state.submitted.reasonIds.map((r) => allReasons.find((x) => x.id === r)?.label ?? r)}
                  reasonText={state.submitted.text || undefined}
                  result={consequence.resultLabel}
                  resultTone={consequence.outcome}
                  timeToDecision={fmtDuration(state.submitted.timeToDecisionMs)}
                  principle={scenario.debrief.principle}
                  principleDetail={scenario.debrief.principleDetail}
                  reflectionPrompt={scenario.debrief.reflectionPrompt}
                  scopeNotes={scenario.debrief.scopeNotes}
                  savedAnswer={state.debriefAnswer}
                  onAnswer={(text) => dispatch({ type: "ANSWER_DEBRIEF", text, now: now() })}
                />

                {scenario.debrief.drill?.length ? (
                  <section aria-labelledby="drill-h">
                    <h3 id="drill-h" className="nameplate text-desk-muted">Targeted drill</h3>
                    <ol className="mt-3 grid gap-2">
                      {scenario.debrief.drill.map((d, i) => (
                        <li key={i} className="flex items-baseline gap-3 rounded-[3px] border border-desk-rule bg-desk px-4 py-2.5 text-sm leading-relaxed text-desk-ink">
                          <span className="mono flex-none text-desk-muted">{String(i + 1).padStart(2, "0")}</span>
                          <span>{fillTokens(d, tokens)}</span>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}

                <section aria-labelledby="replay-h">
                  <h3 id="replay-h" className="nameplate text-desk-muted">Replay</h3>
                  <p className="mt-1 mb-4 text-sm text-desk-muted">Everything you did, in order.</p>
                  <ReplayTimeline rows={buildReplay(scenario, state)} />
                </section>

                <section aria-labelledby="evidence-h">
                  <h3 id="evidence-h" className="nameplate text-desk-muted">Evidence observed in this scenario</h3>
                  <div className="mt-4">
                    <CompetencyEvidence blocks={competencyEvidence(scenario, state)} />
                  </div>
                </section>

                <div className="flex flex-wrap gap-3">
                  <button type="button" className="btn btn-primary" onClick={reset}>
                    Run it again — new data variant
                  </button>
                  <Link href="/scenarios" className="btn btn-desk">Back to scenarios</Link>
                </div>

                <section aria-labelledby="fb-h" className="rounded-[3px] border border-desk-rule bg-desk p-4 sm:p-6">
                  <h3 id="fb-h" className="nameplate text-[var(--accent)]">Help us improve this scenario</h3>
                  <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-desk-muted">
                    GridOps Labs is actively collecting feedback from distribution professionals while the Decision Lab methodology is being developed.
                  </p>
                  <div className="mt-5">
                    <FeedbackForm scenarioId={meta.id} />
                  </div>
                </section>

                <section aria-labelledby="ea-h" className="border-t border-desk-rule pt-8">
                  <h3 id="ea-h" className="font-display text-2xl font-semibold">Want to try the next GridOps Field Test?</h3>
                  <div className="mt-4 max-w-xl">
                    <EarlyAccessForm scenarioId={meta.id} idPrefix={`ea-${meta.slug}`} />
                  </div>
                </section>
              </div>
            )}
          </div>
          </div>
          {phase.type !== "debrief" && <SystemChangeLog rows={changeRows} />}
        </>
      )}

      <footer className="border-t border-desk-rule bg-desk px-4 py-3 text-xs leading-relaxed text-desk-muted sm:px-5">{env.disclaimer}</footer>
    </section>
  );
}

function DeviceList({ scenario, ids, devices, onSelect, done }: { scenario: Scenario; ids: string[]; devices: Record<string, string>; onSelect: (id: string) => void; done: boolean }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Devices on the one-line">
      {ids.map((id) => {
        const e = scenario.topology.edges.find((x) => x.id === id)!;
        const st = devices[id] ?? e.normal;
        return (
          <li key={id}>
            <button type="button" disabled={done} onClick={() => onSelect(id)} className="btn btn-desk min-h-[44px] px-3 text-sm">
              <span className="mono">{e.label}</span>
              <span className="nameplate text-[0.65rem]" style={{ color: st === "open" ? "var(--desk-muted)" : "var(--live)" }}>
                {st}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
