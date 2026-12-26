/**
 * Plain-language primer on how the electric power system fits together, for
 * people new to the field. GridOps specializes in distribution, so generation
 * and transmission link out to authoritative public resources.
 *
 * Voltage ranges are typical, general values — not any specific utility's — and
 * are rounded for teaching. The external links are reputable public sources.
 */

export interface GridStage {
  id: string;
  name: string;
  oneLiner: string;
  voltage: string;
  whatItIs: string[];
  components: string[];
  operatedBy: string;
  /** Mark the stage GridOps focuses on. */
  focus?: boolean;
  /** External learning links for stages we don't specialize in. */
  resources?: { label: string; href: string }[];
}

export const gridStages: GridStage[] = [
  {
    id: "generation",
    name: "Generation",
    oneLiner: "Where electricity is made.",
    voltage: "Generated at ~10–25 kV, then stepped up for transmission",
    whatItIs: [
      "Power plants convert another form of energy — gas, nuclear, hydro, wind, solar, coal — into electricity.",
      "Output is measured in megawatts (MW) and is matched to demand second by second across the whole system.",
    ],
    components: ["Generators / turbines", "Step-up transformers", "Plant switchyard", "Inverters (solar / battery)"],
    operatedBy: "Plant operators and balancing authorities",
    resources: [
      { label: "U.S. EIA — Electricity explained", href: "https://www.eia.gov/energyexplained/electricity/" },
      { label: "U.S. DOE — Office of Electricity", href: "https://www.energy.gov/oe/electricity" },
    ],
  },
  {
    id: "transmission",
    name: "Transmission",
    oneLiner: "The high-voltage highway that moves bulk power long distances.",
    voltage: "High voltage — roughly 69 kV to 765 kV",
    whatItIs: [
      "Large towers and lines carry bulk power from plants toward the regions that need it, often hundreds of miles.",
      "The transmission grid is meshed (networked) and interconnected, so power can flow by many routes. Its reliability is overseen at a regional and national level.",
    ],
    components: ["Transmission lines & towers", "Transmission substations", "Step-down transformers", "Bulk-system protection & SCADA"],
    operatedBy: "Transmission operators, ISOs / RTOs; reliability overseen by NERC",
    resources: [
      { label: "NERC — reliability of the bulk power system", href: "https://www.nerc.com/" },
      { label: "FERC — what FERC does", href: "https://www.ferc.gov/what-ferc-does" },
    ],
  },
  {
    id: "distribution",
    name: "Distribution",
    oneLiner: "The local network that delivers power to homes and businesses.",
    voltage: "Primary ~4 kV–35 kV; service to customers at 120/240 V",
    whatItIs: [
      "A distribution substation steps transmission voltage down and sends it out on feeders to the streets around you.",
      "Most distribution is operated radially — power flows one way from the substation out — with normally-open ties that let operators re-route around a problem.",
      "This is the operating desk GridOps trains for: restoration, abnormal conditions, conflicting information, loading, and the judgment calls in between.",
    ],
    components: ["Distribution substation", "Feeders & laterals", "Breakers / reclosers", "Sectionalizers & switches", "Normally-open ties", "Distribution transformers", "Service drop to the meter"],
    operatedBy: "Distribution system operators — the people GridOps Labs trains",
    focus: true,
  },
];

export interface GlossaryTerm {
  term: string;
  short: string;
  definition: string;
}

/** Common distribution components — the terminology you'll meet on a one-line. */
export const gridGlossary: GlossaryTerm[] = [
  { term: "Substation", short: "Where voltage steps down", definition: "A facility that transforms higher transmission voltage down to distribution voltage and feeds out the feeders through breakers." },
  { term: "Feeder", short: "A circuit out of the substation", definition: "A distribution circuit leaving the substation that carries power to a neighborhood or area. A feeder is split into sections by switches." },
  { term: "Bus", short: "The common connection point", definition: "The shared conductor inside a substation that feeders and transformers connect to." },
  { term: "Breaker (CB)", short: "Opens on a fault", definition: "A circuit breaker protects a feeder: it trips open automatically when it senses a fault, and can be opened or closed by the operator." },
  { term: "Recloser", short: "Trips, then retries", definition: "A breaker that automatically recloses a few times to clear temporary faults; if the fault stays, it locks out open." },
  { term: "Lockout", short: "Stayed open after retries", definition: "The state a breaker/recloser ends in when a fault doesn't clear — it stops trying and remains open until an operator acts." },
  { term: "Sectionalizer / switch", short: "Splits the feeder", definition: "Devices that divide a feeder into sections so a faulted piece can be isolated while the rest is restored." },
  { term: "Normally-open tie", short: "A re-routing link", definition: "A switch that is normally open and connects two feeders. Closing it lets one feeder pick up load from another — if the whole path can carry it." },
  { term: "Distribution transformer", short: "Final step down", definition: "The transformer (often on a pole or pad) that drops primary voltage to the 120/240 V delivered to a building." },
  { term: "Load", short: "Demand on the circuit", definition: "The electrical demand drawn by customers, usually discussed in amps (current) or kW/MW (power)." },
  { term: "SCADA", short: "Remote eyes and hands", definition: "Supervisory Control and Data Acquisition — the system that shows operators remote status/measurements and lets them operate some devices remotely." },
  { term: "One-line diagram", short: "The map of the circuit", definition: "A simplified schematic showing sources, lines, devices, and loads as a single line — the view an operator reasons on." },
];
