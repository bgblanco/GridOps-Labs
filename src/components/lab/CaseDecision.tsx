"use client";

import { useState } from "react";
import type { CapacityDerived, CapacityFixture, Consequence, DecisionOption, DecisionPoint, LabMode } from "@/lib/scenario/schema";
import type { DecisionDraft } from "@/lib/scenario/engine";
import { fillTokens } from "@/lib/scenario/engine";
import { ReasonCapture } from "./ReasonCapture";

export interface ChoicePanelProps {
  point: DecisionPoint;
  draft: DecisionDraft;
  mode?: LabMode;
  tokens?: Record<string, string>;
  /** committed? disables controls */
  locked?: boolean;
  submitLabel?: string;
  onChoose: (optionId: string) => void;
  onReasons: (ids: string[]) => void;
  onText: (t: string) => void;
  onSubmit: () => void;
}

const fill = (s: string, t?: Record<string, string>) => fillTokens(s, t);

/** One selectable decision option. Guided mode adds an optional hint and "Why?". */
function OptionCard({ option, selected, mode, tokens, locked, onChoose }: { option: DecisionOption; selected: boolean; mode?: LabMode; tokens?: Record<string, string>; locked?: boolean; onChoose: (id: string) => void }) {
  const [hintOpen, setHintOpen] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const guided = mode === "guided";
  return (
    <div className={`rounded-[3px] border ${selected ? "border-[var(--accent)] bg-desk-3" : "border-desk-rule bg-desk"} transition-colors`}>
      <button
        type="button"
        aria-pressed={selected}
        disabled={locked}
        onClick={() => onChoose(option.id)}
        className="flex w-full items-start gap-3 px-4 py-3 text-left disabled:opacity-60"
      >
        <span aria-hidden="true" className={`mt-1 h-4 w-4 flex-none rounded-full border-2 ${selected ? "border-[var(--accent)] bg-[var(--accent)]" : "border-desk-muted"}`} />
        <span className="min-w-0">
          <span className="block font-display text-[1.02rem] font-semibold leading-snug text-desk-ink">{fill(option.label, tokens)}</span>
          {option.summary && <span className="mt-0.5 block text-sm text-desk-muted">{fill(option.summary, tokens)}</span>}
          {option.cues?.length > 0 && (
            <span className="mt-2 flex flex-wrap gap-1.5">
              {option.cues.map((c) => (
                <span key={c} className="rounded-[2px] border border-desk-rule px-1.5 py-0.5 text-[0.72rem] text-desk-muted">{fill(c, tokens)}</span>
              ))}
            </span>
          )}
        </span>
      </button>

      {/* Guided-only coaching. Independent mode shows no answer cues. */}
      {guided && (option.guidedHint || option.why?.length) && (
        <div className="flex flex-wrap gap-4 border-t border-desk-rule px-4 py-2 text-xs">
          {option.guidedHint && (
            <button type="button" className="underline underline-offset-2 text-[var(--info)]" aria-expanded={hintOpen} onClick={() => setHintOpen((v) => !v)}>
              {hintOpen ? "Hide hint" : "Senior-operator hint"}
            </button>
          )}
          {option.why?.length ? (
            <button type="button" className="underline underline-offset-2 text-[var(--info)]" aria-expanded={whyOpen} onClick={() => setWhyOpen((v) => !v)}>
              {whyOpen ? "Hide why" : "Why?"}
            </button>
          ) : null}
        </div>
      )}
      {guided && hintOpen && option.guidedHint && (
        <p className="border-t border-desk-rule px-4 py-2 text-sm leading-relaxed text-desk-ink">{fill(option.guidedHint, tokens)}</p>
      )}
      {guided && whyOpen && option.why?.length ? (
        <div className="grid gap-1.5 border-t border-desk-rule px-4 py-2 text-sm leading-relaxed text-desk-ink">
          {option.why.map((w, i) => <p key={i}>{fill(w, tokens)}</p>)}
        </div>
      ) : null}

      {/* Immediate specific feedback the moment this option is chosen (guided only). */}
      {guided && selected && option.immediateFeedback && (
        <p className="rise-in border-t border-[var(--accent)]/40 bg-desk px-4 py-2 text-sm leading-relaxed text-desk-ink" style={{ boxShadow: "inset 3px 0 0 var(--accent)" }} aria-live="polite">
          {fill(option.immediateFeedback, tokens)}
        </p>
      )}
    </div>
  );
}

/** Generic choice decision (follow-up call, handoff) + capacity options. */
export function ChoicePanel({ point, draft, mode, tokens, locked, submitLabel = "Record decision", onChoose, onReasons, onText, onSubmit }: ChoicePanelProps) {
  const chosen = point.options.find((o) => o.id === draft.optionId);
  const needsReason = !point.reasonsOptional;
  const ready = Boolean(chosen) && (!needsReason || draft.reasonIds.length > 0);
  return (
    <div className="grid gap-4">
      <div className="grid gap-2" role="radiogroup" aria-label={point.prompt}>
        {point.options.map((o) => (
          <OptionCard key={o.id} option={o} selected={draft.optionId === o.id} mode={mode} tokens={tokens} locked={locked} onChoose={onChoose} />
        ))}
      </div>
      {chosen && !locked && (
        <div className="rounded-[3px] border border-desk-rule bg-desk-2 p-4">
          <ReasonCapture
            prompt={point.reasonPrompt}
            reasons={point.reasons}
            selected={draft.reasonIds}
            text={draft.text}
            allowFreeText={point.allowFreeText}
            onReasons={onReasons}
            onText={onText}
          />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" disabled={!ready} onClick={onSubmit}>
              {submitLabel}
            </button>
            {needsReason && !draft.reasonIds.length && <span className="text-sm text-desk-muted">Choose at least one reason to continue.</span>}
          </div>
        </div>
      )}
    </div>
  );
}

/** The capacity readout (fictional amps). Numbers come from the active fixture. */
export function CapacityReadout({ fixture, derived }: { fixture: CapacityFixture; derived: CapacityDerived }) {
  const Cell = ({ k, v, tone, note }: { k: string; v: string; tone?: string; note?: string }) => (
    <div className="bg-desk p-3">
      <dt className="nameplate text-[0.66rem] text-desk-muted">{k}</dt>
      <dd className="mono mt-0.5 text-xl text-desk-ink" style={tone ? { color: tone } : undefined}>{v}</dd>
      {note && <p className="mt-1 text-[0.72rem] leading-snug text-desk-muted">{note}</p>}
    </div>
  );
  const u = fixture.units;
  return (
    <section aria-label="Capacity screen — fictional amps" className="overflow-hidden rounded-[3px] border border-desk-rule">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-desk-rule bg-desk px-4 py-2">
        <span className="nameplate text-[0.7rem] text-[var(--info)]">Capacity screen · current ({u})</span>
        <span className="text-[0.72rem] text-desk-muted">Fictional training values, not field ratings</span>
      </header>
      <dl className="grid grid-cols-2 gap-px bg-desk-rule sm:grid-cols-4">
        <Cell k="Modeled path limit" v={`${fixture.pathLimit} ${u}`} />
        <Cell k="Existing demand" v={`${fixture.existingDemand} ${u}`} note="already on the path" />
        <Cell k="Room at the tie point" v={`${fixture.tieRoom} ${u}`} tone="var(--info)" note="the incomplete signal" />
        <Cell k="Requested block" v={`${fixture.requestBlock} ${u}`} />
      </dl>
      <div className="grid grid-cols-2 gap-px border-t border-desk-rule bg-desk-rule">
        <Cell k="Complete-path headroom" v={`${derived.pathHeadroom} ${u}`} tone="var(--accent)" note={`limit ${fixture.pathLimit} − demand ${fixture.existingDemand}`} />
        <Cell k="Request vs. headroom" v={`${fixture.requestBlock} vs ${derived.pathHeadroom} ${u}`} note="which number is the real limit?" />
      </div>
      <p className="border-t border-desk-rule bg-desk px-4 py-2 text-xs leading-relaxed text-desk-muted">
        The tie point shows {fixture.tieRoom} {u} of room — more than the {fixture.requestBlock} {u} requested. Capacity is a property of the <strong className="text-desk-ink">whole path</strong>, where only {derived.pathHeadroom} {u} of headroom exist. Screening nothing operates in the field.
      </p>
    </section>
  );
}

/** Non-committing blocked preview. Committed network state is unchanged. */
export function BlockedPreviewCard({ consequence, tokens }: { consequence: Consequence; tokens?: Record<string, string> }) {
  return (
    <div className="rise-in rounded-[3px] border border-[var(--fault)] bg-desk p-4" style={{ boxShadow: "inset 3px 0 0 var(--fault)" }} role="status" aria-live="polite">
      <p className="nameplate text-[var(--fault)]">Blocked — preview only</p>
      <h4 className="mt-1 font-display text-xl font-semibold text-desk-ink">{fill(consequence.headline, tokens)}</h4>
      {consequence.affectedElement && <p className="mt-1 text-sm text-desk-muted">Affected element: <span className="text-desk-ink">{consequence.affectedElement}</span></p>}
      <div className="mt-3 grid gap-1.5 text-sm leading-relaxed text-desk-ink">
        {consequence.explanation.map((p, i) => <p key={i}>{fill(p, tokens)}</p>)}
      </div>
      <p className="mt-3 rounded-[2px] border border-desk-rule px-3 py-1.5 text-xs text-desk-muted">Nothing was committed. Choose another way to proceed.</p>
    </div>
  );
}
