"use client";

import { useState } from "react";
import { markComplete } from "@/lib/academy/progress";
import { track } from "@/lib/analytics/tracker";

const LESSON_ID = "l2-diagram";

const IDENTIFY = [
  { id: "source", label: "The source", correct: false, feedback: "The source is where power enters the diagram — it feeds the line, but it isn't what re-routes between neighborhoods." },
  { id: "feeder", label: "The feeder line", correct: false, feedback: "The feeder is the main line carrying power. On its own it doesn't open or close — look for the device that can." },
  { id: "switch", label: "The switch", correct: true, feedback: "Right. The switch can be opened or closed to connect or disconnect the Library branch from the feeder — that's how power is re-routed." },
  { id: "neighborhood", label: "A neighborhood", correct: false, feedback: "A neighborhood is a load being served. It's what receives power, not what re-routes it." },
];

/** An accessible, fictional one-line diagram with a legend, a text equivalent, and an identify task. */
export function GridDiagram({ onComplete }: { onComplete?: () => void }) {
  const [picked, setPicked] = useState<string>();
  const [solved, setSolved] = useState(false);
  const chosen = IDENTIFY.find((c) => c.id === picked);

  function pick(id: string) {
    setPicked(id);
    const c = IDENTIFY.find((x) => x.id === id);
    if (c?.correct && !solved) {
      setSolved(true);
      markComplete(LESSON_ID);
      track("lessonCompleted", { lesson: LESSON_ID });
      onComplete?.();
    }
  }

  return (
    <div className="grid gap-5">
      <figure className="rounded-[4px] border border-rule bg-surface p-4">
        <svg viewBox="0 0 420 200" className="w-full" role="img" aria-labelledby="gd-title gd-desc" style={{ maxHeight: 280 }}>
          <title id="gd-title">Fictional one-line diagram of Bell Creek</title>
          <desc id="gd-desc">
            A source on the left feeds a horizontal feeder line to a junction. From the junction, one branch serves the Oak Street neighborhood. A switch on a second branch can connect or disconnect the Library neighborhood from the same feeder.
          </desc>
          {/* feeder + branches */}
          <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" className="text-ink">
            <line x1="40" y1="100" x2="170" y2="100" />
            <line x1="170" y1="100" x2="300" y2="55" />
            <line x1="170" y1="100" x2="230" y2="145" />
            <line x1="268" y1="145" x2="360" y2="145" />
          </g>
          {/* switch (gap with hinged blade) between 230 and 268 on the lower branch */}
          <g className="text-[color:var(--accent)]">
            <circle cx="230" cy="145" r="4" fill="currentColor" />
            <line x1="230" y1="145" x2="262" y2="131" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
            <circle cx="268" cy="145" r="4" fill="currentColor" />
          </g>
          {/* source node */}
          <circle cx="40" cy="100" r="8" className="fill-[color:var(--accent)]" />
          {/* neighborhood markers */}
          <g className="fill-ink">
            <rect x="300" y="42" width="20" height="16" rx="2" />
            <rect x="360" y="132" width="20" height="16" rx="2" />
          </g>
          {/* labels */}
          <g className="fill-ink" fontSize="13" fontFamily="var(--font-mono, monospace)">
            <text x="26" y="128" className="fill-[color:var(--muted)]">Source</text>
            <text x="95" y="92" className="fill-[color:var(--muted)]">Feeder</text>
            <text x="326" y="54">Oak St</text>
            <text x="300" y="175" className="fill-[color:var(--accent-ink)]">Switch</text>
            <text x="330" y="128">Library</text>
          </g>
        </svg>
        <figcaption className="mt-3 grid gap-2 text-sm text-ink-2">
          <p className="nameplate text-[0.64rem] text-muted">Legend</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            <li>● Source — where power enters</li>
            <li>── Feeder — the main line</li>
            <li>╱ Switch — opens / closes a branch</li>
            <li>▭ Neighborhood — a load served</li>
          </ul>
          <details className="mt-1">
            <summary className="cursor-pointer text-muted underline underline-offset-2">Text description of this diagram</summary>
            <p className="mt-2 leading-relaxed">A source on the left connects through a feeder line to a junction. One branch from the junction serves the Oak Street neighborhood directly. A second branch passes through a switch before reaching the Library neighborhood, so opening the switch disconnects the Library while Oak Street stays fed. The diagram shows how things are drawn, not their live condition.</p>
          </details>
        </figcaption>
      </figure>

      <div className="grid gap-3">
        <p className="font-display text-lg font-semibold text-ink">Which element can connect or disconnect the Library from the feeder?</p>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Identify the element">
          {IDENTIFY.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={picked === c.id}
              onClick={() => pick(c.id)}
              className={`rounded-[3px] border bg-surface px-4 py-3 text-left transition-colors hover:border-ink ${picked === c.id ? (c.correct ? "border-[var(--live,#2faa6a)]" : "border-[var(--fault,#d9534f)]") : "border-rule"}`}
            >
              <span className="text-[0.97rem] text-ink">{c.label}</span>
            </button>
          ))}
        </div>
        {chosen && (
          <p role="status" aria-live="polite" className="rise-in rounded-[3px] border px-4 py-3 text-[0.95rem] leading-relaxed text-ink" style={{ borderColor: chosen.correct ? "var(--live, #2faa6a)" : "var(--fault, #d9534f)" }}>
            <span className="nameplate mr-2 text-[0.64rem]" style={{ color: chosen.correct ? "var(--live, #2faa6a)" : "var(--fault, #d9534f)" }}>{chosen.correct ? "Correct" : "Not quite"}</span>
            {chosen.feedback}
          </p>
        )}
      </div>
    </div>
  );
}
