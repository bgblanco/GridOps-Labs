"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lessons } from "@/lib/content/academy";
import { getCompleted, resetProgress } from "@/lib/academy/progress";

export function AcademyProgressList() {
  const [completed, setCompleted] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setCompleted(getCompleted());
    setReady(true);
  }, []);

  const doneCount = lessons.filter((l) => completed.includes(l.id)).length;
  const nextLesson = lessons.find((l) => !completed.includes(l.id)) ?? lessons[0];

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="nameplate text-[0.7rem] text-muted" aria-live="polite">
          {ready ? `${doneCount} of ${lessons.length} lessons complete` : `${lessons.length} lessons`}
        </p>
        {ready && doneCount > 0 && (
          <button type="button" className="mono text-xs text-muted underline underline-offset-2 hover:text-ink" onClick={() => { resetProgress(); setCompleted([]); }}>
            Reset my progress
          </button>
        )}
      </div>

      <ol className="mt-4 grid gap-3">
        {lessons.map((l) => {
          const done = ready && completed.includes(l.id);
          return (
            <li key={l.id}>
              <Link
                href={`/academy/${l.slug}`}
                className="flex items-center gap-4 rounded-[4px] border border-rule bg-surface p-4 transition-colors hover:border-ink"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 flex-none items-center justify-center rounded-full border text-sm font-semibold ${done ? "border-[var(--live,#2faa6a)] text-[var(--live,#2faa6a)]" : "border-rule-strong text-muted"}`}
                >
                  {done ? "✓" : l.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[1.15rem] font-semibold leading-snug text-ink">{l.title}</span>
                  <span className="mt-0.5 block text-sm text-ink-2">{l.objective}</span>
                </span>
                <span className="mono hidden flex-none text-xs text-muted sm:block">{l.minutes} min{done ? " · done" : ""}</span>
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={`/academy/${nextLesson.slug}`} className="btn btn-primary">
          {ready && doneCount > 0 ? (doneCount < lessons.length ? "Resume the course" : "Review the course") : "Start the course"}
        </Link>
        <Link href="/scenarios/dl-001-the-easy-tie" className="btn btn-ghost">Skip to a simulation</Link>
      </div>
    </div>
  );
}
