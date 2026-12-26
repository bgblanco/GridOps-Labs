import type { Metadata } from "next";
import { DecisionLabsView } from "@/components/views/DecisionLabsView";

export const metadata: Metadata = {
  title: "Scenarios",
  description:
    "The GridOps scenario library: distribution operator training scenarios across restoration, SCADA & telecom, alarms, loading, protection, and operational judgment. Play The Easy Tie free, no account needed.",
  keywords: [
    "distribution operator training scenarios",
    "SCADA operator training",
    "distribution restoration training",
    "alarm management training",
    "distribution switching training",
    "scenario-based utility training",
  ],
  alternates: { canonical: "/scenarios" },
};

export default function Page() {
  return <DecisionLabsView />;
}
