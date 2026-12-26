import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LabView } from "@/components/views/LabView";
import { getScenario, scenarios } from "@/lib/scenarios";

export function generateStaticParams() {
  return scenarios.map((s) => ({ slug: s.metadata.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = getScenario((await params).slug);
  if (!s) return {};
  const title = `${s.metadata.id} — ${s.metadata.title}`;
  return {
    title,
    description: s.metadata.summary,
    alternates: { canonical: `/scenarios/${s.metadata.slug}` },
    openGraph: { title: `${title} · GridOps Labs`, description: s.metadata.summary, url: `/scenarios/${s.metadata.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const s = getScenario((await params).slug);
  if (!s) notFound();
  return <LabView scenario={s} />;
}
