import Link from "next/link";
import { PageHeader, Section, Disclaimer } from "@/components/site/Section";
import { gridStages, gridGlossary } from "@/lib/content/gridPrimer";
import { site, CTA } from "@/lib/content/site";

export function LearnView() {
  return (
    <>
      <PageHeader
        eyebrow="Grid 101"
        title="How the power system fits together."
        intro={
          <>
            <p>There are three stages between a power plant and the lights in a room: <strong className="text-ink">generation</strong>, <strong className="text-ink">transmission</strong>, and <strong className="text-ink">distribution</strong>. They run at different voltages, look different, and are operated by different people.</p>
            <p>GridOps Labs specializes in the last one — distribution. This page is a plain-language starting point if you&apos;re new to the field, with links out to trusted sources for the parts we don&apos;t specialize in.</p>
          </>
        }
      />

      <Section id="stages" eyebrow="The three stages" title="Generation → transmission → distribution." tight
        intro={<p>Power is made, moved a long way at high voltage, then delivered locally at lower voltage. Each step hands off to the next.</p>}>
        <ol className="mt-10 grid gap-5 lg:grid-cols-3">
          {gridStages.map((s, i) => (
            <li
              key={s.id}
              className={`flex flex-col rounded-[4px] border p-5 ${s.focus ? "border-[var(--accent)] bg-surface" : "border-rule bg-surface"}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="mono text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
                {s.focus && <span className="nameplate rounded-[2px] border border-[var(--accent)] px-1.5 py-0.5 text-[0.6rem] text-accent-ink">We specialize here</span>}
              </div>
              <h3 className="mt-1 font-display text-2xl font-semibold text-ink">{s.name}</h3>
              <p className="mt-1 text-[1.02rem] font-medium text-ink-2">{s.oneLiner}</p>
              <p className="mono mt-3 text-[0.8rem] uppercase tracking-wide text-muted">{s.voltage}</p>
              <div className="mt-3 grid gap-2 text-[0.97rem] leading-relaxed text-ink-2">
                {s.whatItIs.map((p, j) => <p key={j}>{p}</p>)}
              </div>
              <div className="mt-4">
                <p className="nameplate text-[0.66rem] text-muted">Key components</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {s.components.map((c) => (
                    <li key={c} className="rounded-[2px] border border-rule px-1.5 py-0.5 text-[0.72rem] text-ink-2">{c}</li>
                  ))}
                </ul>
              </div>
              <p className="mt-4 text-[0.9rem] text-muted"><span className="text-ink-2">Operated by:</span> {s.operatedBy}</p>
              <div className="mt-auto pt-4">
                {s.focus ? (
                  <Link href={CTA.primary.href} className="btn btn-ink min-h-[40px] px-4 text-sm">{CTA.primary.label}</Link>
                ) : s.resources ? (
                  <div className="grid gap-1.5">
                    <p className="nameplate text-[0.62rem] text-muted">Learn more (external)</p>
                    {s.resources.map((r) => (
                      <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className="text-[0.9rem] text-accent-ink underline underline-offset-4 hover:text-ink">
                        {r.label} ↗
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="glossary" tone="raised" eyebrow="Legend & terminology" title="The common pieces of a distribution circuit."
        intro={<p>These are the components you&apos;ll meet on a one-line diagram inside a Decision Lab. Plain definitions so the labels aren&apos;t in the way of the thinking.</p>}>
        <dl className="mt-10 grid gap-px overflow-hidden rounded-[3px] border border-rule bg-rule sm:grid-cols-2">
          {gridGlossary.map((g) => (
            <div key={g.term} className="bg-surface p-5">
              <dt className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-[1.15rem] font-semibold text-ink">{g.term}</span>
                <span className="mono text-[0.72rem] uppercase tracking-wide text-muted">{g.short}</span>
              </dt>
              <dd className="mt-1.5 text-[0.97rem] leading-relaxed text-ink-2">{g.definition}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="focus" eyebrow="Where GridOps fits" title="We train the distribution operating desk.">
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <div className="grid gap-3 text-[1.05rem] leading-relaxed text-ink-2">
            <p>Generation and transmission are their own disciplines, with their own operators and their own training. We don&apos;t teach those — the links above point to authoritative sources if you want to go deeper there.</p>
            <p>What GridOps Labs builds is repeated, scenario-based practice for <strong className="text-ink">distribution system operators</strong>: the judgment calls made on the desk when the picture is incomplete. The same reasoning transfers across utilities even when the screens and equipment differ.</p>
          </div>
          <div className="rounded-[4px] border border-rule bg-surface p-5">
            <p className="nameplate text-accent-ink">Start practicing</p>
            <p className="mt-2 text-[0.97rem] leading-relaxed text-ink-2">Take the desk on the fictional Summit Grid — no account needed.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={CTA.primary.href} className="btn btn-primary min-h-[40px] px-4 text-sm">{CTA.primary.label}</Link>
              <Link href={CTA.explore.href} className="btn btn-ghost min-h-[40px] px-4 text-sm">{CTA.explore.label}</Link>
            </div>
          </div>
        </div>
        <Disclaimer className="mt-12 max-w-3xl" text={`Voltages and descriptions here are typical, general figures for learning — not any specific utility's. ${site.disclaimer}`} />
      </Section>
    </>
  );
}
