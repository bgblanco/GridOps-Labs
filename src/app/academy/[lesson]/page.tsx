import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonRunner } from "@/components/academy/LessonRunner";
import { getLesson, lessons } from "@/lib/content/academy";

export function generateStaticParams() {
  return lessons.map((l) => ({ lesson: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lesson: string }> }): Promise<Metadata> {
  const l = getLesson((await params).lesson);
  if (!l) return {};
  return {
    title: `${l.title} — GridOps Academy`,
    description: l.objective,
    alternates: { canonical: `/academy/${l.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ lesson: string }> }) {
  const l = getLesson((await params).lesson);
  if (!l) notFound();
  const prevL = lessons.find((x) => x.n === l.n - 1);
  const nextL = lessons.find((x) => x.n === l.n + 1);
  return (
    <LessonRunner
      lesson={l}
      prev={prevL ? { slug: prevL.slug, title: `Lesson ${prevL.n}` } : undefined}
      next={nextL ? { slug: nextL.slug, title: nextL.title } : undefined}
    />
  );
}
