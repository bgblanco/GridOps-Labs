"use client";

import { useState } from "react";
import type { LessonQuestion as LQ } from "@/lib/content/academy";
import { markComplete } from "@/lib/academy/progress";
import { track } from "@/lib/analytics/tracker";

/** A single multiple-choice question. Feedback appears only after an answer; retry is always allowed. */
export function LessonQuestion({ question, lessonId, onComplete }: { question: LQ; lessonId: string; onComplete?: () => void }) {
  const [picked, setPicked] = useState<string>();
  const [solved, setSolved] = useState(false);
  const chosen = question.choices.find((c) => c.id === picked);

  function pick(id: string) {
    setPicked(id);
    const c = question.choices.find((x) => x.id === id);
    if (c?.correct && !solved) {
      setSolved(true);
      markComplete(lessonId);
      track("lessonCompleted", { lesson: lessonId });
      onComplete?.();
    }
  }

  return (
    <div className="grid gap-4">
      <p className="font-display text-xl font-semibold text-ink">{question.prompt}</p>
      <div className="grid gap-2" role="radiogroup" aria-label={question.prompt}>
        {question.choices.map((c) => {
          const active = picked === c.id;
          const tone = active ? (c.correct ? "border-[var(--live,#2faa6a)]" : "border-[var(--fault,#d9534f)]") : "border-rule";
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => pick(c.id)}
              className={`rounded-[3px] border ${tone} bg-surface px-4 py-3 text-left transition-colors hover:border-ink`}
            >
              <span className="text-[0.98rem] text-ink">{c.label}</span>
            </button>
          );
        })}
      </div>
      {chosen && (
        <div
          role="status"
          aria-live="polite"
          className="rise-in rounded-[3px] border px-4 py-3 text-[0.97rem] leading-relaxed"
          style={{ borderColor: chosen.correct ? "var(--live, #2faa6a)" : "var(--fault, #d9534f)", color: "var(--ink)" }}
        >
          <span className="nameplate mr-2 text-[0.66rem]" style={{ color: chosen.correct ? "var(--live, #2faa6a)" : "var(--fault, #d9534f)" }}>
            {chosen.correct ? "Correct" : "Not quite"}
          </span>
          {chosen.feedback}
        </div>
      )}
    </div>
  );
}
