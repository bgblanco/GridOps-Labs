import type { Metadata } from "next";
import { PageHeader } from "@/components/site/Section";
import { AcademyProgressList } from "@/components/academy/AcademyProgressList";
import { COURSE } from "@/lib/content/academy";

export const metadata: Metadata = {
  title: "GridOps Academy — Inside the Control Room",
  description:
    "A free, beginner-friendly mini-course on how a utility control room thinks: who does what during an outage, how to read a one-line grid diagram, and how to tell a new update from a repeat. No account needed.",
  keywords: ["electric utility control room basics", "learn grid operations", "distribution operator training course", "one-line diagram basics", "free utility operations course"],
  alternates: { canonical: "/academy" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="GridOps Academy"
        title={COURSE.title}
        intro={
          <>
            <p>{COURSE.tagline}</p>
            <p>{COURSE.summary}</p>
            <p className="text-sm text-muted">Free · no account needed · fictional examples that supplement, never replace, approved employer training.</p>
          </>
        }
      />
      <section className="mx-auto max-w-3xl px-4 sm:px-6">
        <AcademyProgressList />
      </section>
    </>
  );
}
