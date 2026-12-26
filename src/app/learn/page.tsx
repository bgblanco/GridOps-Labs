import type { Metadata } from "next";
import { LearnView } from "@/components/views/LearnView";

export const metadata: Metadata = {
  title: "Grid 101 — how the power system fits together",
  description:
    "A plain-language primer on the electric power system: generation, transmission, and distribution — how they differ, and the common components of a distribution circuit. GridOps Labs specializes in distribution operator training.",
  keywords: [
    "how the electric grid works",
    "generation transmission distribution",
    "electric distribution basics",
    "power system components",
    "distribution operator terminology",
  ],
  alternates: { canonical: "/learn" },
};

export default function Page() {
  return <LearnView />;
}
