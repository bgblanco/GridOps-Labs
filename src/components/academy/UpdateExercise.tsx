"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { updateExerciseVariants, type UpdateEvent } from "@/lib/content/academy";
import { markComplete } from "@/lib/academy/progress";
import { track } from "@/lib/analytics/tracker";

const EXERCISE_ID = "l3-updates";

interface Choice {
  id: string;
  label: string;
  correct: boolean;
  feedback: string;
}

const Q1: Choice[] = [
  { id: "yes", label: "Yes — two screens showing it means it's confirmed.", correct: false, feedback: "Both screens show the same report from the same source. A second display repeating the same information isn't a second, independent observation." },
  { id: "no", label: "No — it's the same report from the same source, shown again.", correct: true, feedback: "Right. Screen B repeats Screen A's information (same source, same update time). A repeat is not independent confirmation." },
  { id: "cant", label: "There's no way to tell.", correct: false, feedback: "You can tell: both displays cite the same source and the same update time. That makes B a repeat of A, not independent." },
];

const Q2: Choice[] = [
  { id: "cause", label: "The storm caused equipment to fail in that neighborhood.", correct: false, feedback: "A crew seeing darkness is a real observation, but it doesn't establish a cause or an equipment state. That's still an open question." },
  { id: "dark", label: "A neighborhood is dark — but the cause and equipment status are still unknown.", correct: true, feedback: "Yes. The crew message is a new, independent observation of darkness. It's worth acting on as information — while the cause and equipment state remain to be confirmed." },
  { id: "confirm", label: "It confirms the report already on Screen A and B.", correct: false, feedback: "The crew message is about observed darkness; it isn't a confirmation of the display's report. Keep the observation and the display separate." },
];

function Timeline({ events }: { events: UpdateEvent[] }) {
  return (
    <ol className="grid gap-2" aria-label="Incoming updates, in order">
      {[...events]
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((e, i) => (
          <li key={i} className="flex items-baseline gap-3 rounded-[3px] border border-rule bg-surface px-4 py-2.5">
            <span className="mono flex-none text-sm text-muted">{e.time}</span>
            <span className="text-[0.95rem] text-ink">
              <span className="font-semibold">{e.source}</span>
              <span className="ml-1 rounded-[2px] border border-rule px-1 py-0.5 text-[0.64rem] uppercase tracking-wide text-muted">{e.kind === "display" ? "display" : "crew"}</span>
              <span className="mt-0.5 block text-ink-2">{e.text}{e.updatedAt ? ` (information last updated ${e.updatedAt})` : ""}</span>
            </span>
          </li>
        ))}
    </ol>
  );
}

function Question({ title, choices, onSolved }: { title: string; choices: Choice[]; onSolved: () => void }) {
  const [picked, setPicked] = useState<string>();
  const [solved, setSolved] = useState(false);
  const chosen = choices.find((c) => c.id === picked);
  return (
    <div className="grid gap-3">
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      <div className="grid gap-2" role="radiogroup" aria-label={title}>
        {choices.map((c) => {
          const active = picked === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setPicked(c.id);
                if (c.correct && !solved) {
                  setSolved(true);
                  onSolved();
                }
              }}
              className={`rounded-[3px] border bg-surface px-4 py-3 text-left transition-colors hover:border-ink ${active ? (c.correct ? "border-[var(--live,#2faa6a)]" : "border-[var(--fault,#d9534f)]") : "border-rule"}`}
            >
              <span className="text-[0.97rem] text-ink">{c.label}</span>
            </button>
          );
        })}
      </div>
      {chosen && (
        <p role="status" aria-live="polite" className="rise-in rounded-[3px] border px-4 py-3 text-[0.95rem] leading-relaxed text-ink" style={{ borderColor: chosen.correct ? "var(--live, #2faa6a)" : "var(--fault, #d9534f)" }}>
          <span className="nameplate mr-2 text-[0.64rem]" style={{ color: chosen.correct ? "var(--live, #2faa6a)" : "var(--fault, #d9534f)" }}>{chosen.correct ? "Sound reasoning" : "Reconsider"}</span>
          {chosen.feedback}
        </p>
      )}
    </div>
  );
}

/** entry controls the closing call-to-action. */
export function UpdateExercise({ entry = "standalone" }: { entry?: "course" | "standalone" | "careers" }) {
  const [variant, setVariant] = useState(0);
  const events = useMemo(() => updateExerciseVariants[variant % updateExerciseVariants.length], [variant]);
  const [q1, setQ1] = useState(false);
  const [q2, setQ2] = useState(false);
  const done = q1 && q2; // completion is persisted when Q2 is solved

  return (
    <div className="grid gap-6">
      <section aria-label="Updates">
        <p className="nameplate text-[0.68rem] text-accent-ink">The updates</p>
        <div className="mt-2">
          <Timeline events={events} />
        </div>
      </section>

      <Question
        title="1. Is the second display independent confirmation of the first?"
        choices={Q1}
        onSolved={() => { setQ1(true); track("exerciseStepCompleted", { exercise: EXERCISE_ID, step: 1 }); }}
      />

      {q1 && (
        <Question
          title="2. Which conclusion does the crew message best support?"
          choices={Q2}
          onSolved={() => { setQ2(true); markComplete(EXERCISE_ID); track("exerciseCompleted", { exercise: EXERCISE_ID }); }}
        />
      )}

      {done && (
        <div className="rise-in grid gap-4 rounded-[4px] border border-[var(--accent)] bg-surface p-5">
          <div>
            <p className="nameplate text-accent-ink">Debrief</p>
            <p className="mt-2 text-[1rem] leading-relaxed text-ink-2">
              Three different times are easy to confuse: when a <strong className="text-ink">display was updated</strong>, when something was <strong className="text-ink">observed</strong>, and whether two reports are <strong className="text-ink">truly independent</strong>. A display repeating an earlier report is not new confirmation — and a fresh observation of darkness still doesn&apos;t establish a cause or an equipment state.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-ghost min-h-[44px] px-4" onClick={() => { setVariant((v) => v + 1); setQ1(false); setQ2(false); }}>
              Retry with the timing changed
            </button>
            {entry === "standalone" || entry === "careers" ? (
              <>
                <Link href="/academy" className="btn btn-ink min-h-[44px] px-4">Continue the free course</Link>
                <Link href="/scenarios/dl-001-the-easy-tie" className="btn btn-primary min-h-[44px] px-4">Try the related simulation</Link>
              </>
            ) : (
              <Link href="/scenarios/dl-001-the-easy-tie" className="btn btn-primary min-h-[44px] px-4">Try the related simulation</Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
