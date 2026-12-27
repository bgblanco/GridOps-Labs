"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lesson } from "@/lib/content/academy";
import { isComplete } from "@/lib/academy/progress";
import { track } from "@/lib/analytics/tracker";
import { LessonQuestion } from "./LessonQuestion";
import { GridDiagram } from "./GridDiagram";
import { UpdateExercise } from "./UpdateExercise";

export function LessonRunner({ lesson, prev, next }: { lesson: Lesson; prev?: { slug: string; title: string }; next?: { slug: string; title: string } }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDone(isComplete(lesson.id));
    track("lessonStarted", { lesson: lesson.id });
  }, [lesson.id]);

  return (
    <article className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <nav className="text-sm text-muted">
        <Link href="/academy" className="underline underline-offset-4 hover:text-ink">GridOps Academy</Link>
        <span className="mx-1.5">/</span>
        <span>Lesson {lesson.n}</span>
      </nav>

      <header className="mt-4">
        <p className="nameplate text-accent-ink">Inside the Control Room · Lesson {lesson.n}</p>
        <h1 className="mt-2 text-[clamp(1.9rem,4.6vw,2.8rem)] font-semibold leading-tight text-ink">{lesson.title}</h1>
        <p className="mt-3 rounded-[3px] border border-rule bg-surface px-4 py-2 text-[0.97rem] text-ink-2">
          <span className="nameplate mr-2 text-[0.64rem] text-muted">Objective</span>{lesson.objective}
        </p>
      </header>

      <div className="mt-8 grid gap-5 text-[1.05rem] leading-relaxed text-ink-2">
        {lesson.intro.map((p, i) => <p key={i}>{p}</p>)}
      </div>

      {lesson.body.map((sec) => (
        <section key={sec.heading} className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">{sec.heading}</h2>
          <div className="mt-2 grid gap-3 text-[1.03rem] leading-relaxed text-ink-2">
            {sec.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </section>
      ))}

      {/* The activity */}
      <section className="mt-10 rounded-[4px] border border-rule bg-[color:var(--surface-2,var(--surface))] p-5 sm:p-6" aria-label="Your turn">
        <p className="nameplate text-[0.68rem] text-accent-ink">Your turn</p>
        <div className="mt-4">
          {lesson.kind === "reading" && lesson.question && (
            <LessonQuestion question={lesson.question} lessonId={lesson.id} onComplete={() => setDone(true)} />
          )}
          {lesson.kind === "diagram" && <GridDiagram onComplete={() => setDone(true)} />}
          {lesson.kind === "exercise" && <UpdateExercise entry="course" />}
        </div>
      </section>

      {/* Takeaway + next step: shown once the activity is complete */}
      {(done || lesson.kind === "exercise") && (
        <section className="rise-in mt-8 border-t border-rule pt-6">
          <p className="nameplate text-[0.66rem] text-muted">Takeaway</p>
          <p className="mt-2 text-[1.05rem] leading-relaxed text-ink">{lesson.takeaway}</p>
          {lesson.nextStepNote && <p className="mt-2 text-sm text-muted">{lesson.nextStepNote}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {prev ? (
              <Link href={`/academy/${prev.slug}`} className="btn btn-ghost min-h-[44px] px-4">← {prev.title}</Link>
            ) : <span />}
            {next ? (
              <Link href={`/academy/${next.slug}`} className="btn btn-primary min-h-[44px] px-4">Next: {next.title} →</Link>
            ) : (
              <Link href="/scenarios/dl-001-the-easy-tie" className="btn btn-primary min-h-[44px] px-4">Try the related simulation →</Link>
            )}
          </div>
        </section>
      )}
    </article>
  );
}
