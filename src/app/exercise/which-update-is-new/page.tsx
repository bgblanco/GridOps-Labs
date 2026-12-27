import type { Metadata } from "next";
import Link from "next/link";
import { UpdateExercise } from "@/components/academy/UpdateExercise";

export const metadata: Metadata = {
  title: "Which update is actually new? — a 2-minute exercise",
  description:
    "A free, no-signup exercise: tell the difference between a display repeating an old report and a genuinely new, independent observation. The core habit utility operators rely on.",
  alternates: { canonical: "/exercise/which-update-is-new" },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="nameplate text-accent-ink">Free exercise · 2 minutes</p>
      <h1 className="mt-2 text-[clamp(1.9rem,4.6vw,2.8rem)] font-semibold leading-tight text-ink">Which update is actually new?</h1>
      <p className="mt-3 max-w-[60ch] text-[1.05rem] leading-relaxed text-ink-2">
        Updates are arriving at the desk. Before acting on “the latest” one, decide what&apos;s genuinely new — and what it actually establishes. No account needed.
      </p>
      <div className="mt-8">
        <UpdateExercise entry="standalone" />
      </div>
      <p className="mt-10 text-sm text-muted">
        This is a fictional training exercise from <Link href="/academy" className="underline underline-offset-4 hover:text-ink">GridOps Academy</Link>. It supplements, and never replaces, approved employer training.
      </p>
    </div>
  );
}
