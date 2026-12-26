import { sme, type Scenario } from "../scenario/schema";

/**
 * DL-001 — The Easy Tie
 *
 * EVERYTHING in this file is a FICTIONAL TRAINING VALUE for the fictional
 * Summit Grid. Device ids, feeder numbers, substation names, customer counts
 * and the abstract capacity model are illustrative and are not taken from any
 * real utility. The capacity screen uses ABSTRACT LOAD UNITS for a simplified
 * planning exercise — they are model values, not field ratings or amps.
 *
 * Training objective: recognize that an apparent connection (a tie that
 * "appears available", a crew "standing by") does not establish available
 * capacity across the entire alternate path. A connection is not capacity.
 *
 * Base fixture:    limit 100, demand 72, request 36, tie room 50
 *   → path headroom 28; the full request exceeds it by 8  → defer.
 * Replay variant:  same limit/request, demand 58
 *   → path headroom 42; the full request fits with 6 to spare → proceed.
 * So "always defer" fails on replay; the answer depends on the numbers.
 *
 * Values that need SME review before public release are marked with sme(...)
 * and listed in docs/technical-validation.md.
 */

export const dl001: Scenario = {
  metadata: {
    id: "DL-001",
    slug: "dl-001-the-easy-tie",
    series: "GridOps Field Test",
    title: "The Easy Tie",
    status: "public-beta",
    estimatedMinutes: [4, 7],
    modes: ["guided", "independent"],
    principle: "A connection is not capacity.",
    principleDetail:
      "A tie that appears available, and a crew standing by at it, tell you a path exists and a crew is ready. Neither establishes that the complete alternate path can carry the transfer.",
    summary:
      "Feeder 120 locks out in a storm. Feeder 121 looks available across a normally-open tie and a crew is standing by. Screen the transfer against the whole path before anyone closes anything.",
    viewLevel: "training",
    competencies: ["SYSTEM_AWARENESS", "ELECTRICAL_AWARENESS", "INFORMATION_AWARENESS", "OPERATIONAL_JUDGMENT", "EXECUTION_DISCIPLINE", "WORKLOAD_PRIORITIZATION"],
    judgmentElements: [
      "An obvious choice (the tie has room) with a hidden constraint (the whole path does not)",
      "A tempting but flawed action: treating a crew standing by as proof of capacity",
      "A recoverable mistake: proposing the full block and seeing it blocked",
      "A valid reason not to act yet: deferring the full request and documenting the shortfall",
      "A data variant on replay so 'always defer' fails",
    ],
  },

  environment: {
    utility: "Summit Electric",
    grid: "Summit Grid",
    fictional: true,
    primaryFeeder: "Feeder 120",
    disclaimer:
      "Fictional training simulation. Follow your utility's approved procedures. Summit Grid is a fictional training environment; GridOps Labs provides educational training content and does not replace employer operating procedures, qualification requirements, safety rules, or authorization to operate electrical systems. The capacity screen uses abstract model units, not field ratings.",
    heroImage: "/summit-grid-hero.jpg",
    heroImageAlt:
      "Summit Electric distribution system at night in a storm: Feeder 120 is in CB-120 lockout, a normally-open tie reaches alternate source Feeder 121 — the tie is available, but is the whole path?",
  },

  topology: {
    viewBox: { width: 1000, height: 390 },
    revealFeeders: [{ feeder: "F121", atPhase: "ph-plan" }],
    nodes: [
      { id: "src120", kind: "source", x: 40, y: 170, label: "SUMMIT SUB", sublabel: "Bank 1", labelAt: "above" },
      { id: "n1", kind: "junction", x: 150, y: 170 },
      { id: "n2", kind: "junction", x: 300, y: 170 },
      { id: "n3", kind: "junction", x: 360, y: 170 },
      { id: "n4", kind: "junction", x: 500, y: 170 },
      { id: "n5", kind: "junction", x: 560, y: 170 },
      { id: "n6", kind: "junction", x: 760, y: 170 },
      { id: "m4", kind: "end", x: 900, y: 170 },
      { id: "src121", kind: "source", x: 40, y: 330, label: "CEDAR FLAT SUB", sublabel: "Bank 2 · Feeder 121", labelAt: "below" },
      { id: "m1", kind: "junction", x: 150, y: 330 },
      { id: "m2", kind: "junction", x: 340, y: 330 },
      { id: "m3", kind: "junction", x: 560, y: 330 },
    ],
    edges: [
      // Feeder 120 (faulted feeder)
      { id: "CB-120", kind: "breaker", from: "src120", to: "n1", feeder: "F120", label: "CB-120", trainingLabel: "Feeder Breaker", normal: "closed", labelAt: "below" },
      { id: "S1", kind: "line", from: "n1", to: "n2", feeder: "F120", label: "Section 1" },
      { id: "SW-1201", kind: "switch", from: "n2", to: "n3", feeder: "F120", label: "SW-1201", trainingLabel: "North Isolation", normal: "closed", labelAt: "below" },
      { id: "S2", kind: "line", from: "n3", to: "n4", feeder: "F120", label: "Section 2" },
      { id: "SW-1202", kind: "switch", from: "n4", to: "n5", feeder: "F120", label: "SW-1202", trainingLabel: "South Isolation", normal: "closed", labelAt: "below" },
      { id: "S3", kind: "line", from: "n5", to: "n6", feeder: "F120", label: "Section 3", pathGroups: ["path-A"] },
      { id: "S4", kind: "line", from: "n6", to: "m4", feeder: "F120", label: "Section 3 end", pathGroups: ["path-A"] },
      // Normally-open tie to Feeder 121
      { id: "TIE-121", kind: "tie", from: "n5", to: "m3", feeder: "TIE", label: "TIE-121", caption: "N.O. tie", trainingLabel: "The Easy Tie", normal: "open", labelAt: "right", pathGroups: ["path-A"] },
      // Feeder 121 (alternate source / path)
      { id: "CB-121", kind: "breaker", from: "src121", to: "m1", feeder: "F121", label: "CB-121", normal: "closed", labelAt: "above", pathGroups: ["path-A"] },
      { id: "F121-A", kind: "line", from: "m1", to: "m2", feeder: "F121", label: "Feeder 121", pathGroups: ["path-A"] },
      { id: "F121-B", kind: "line", from: "m2", to: "m3", feeder: "F121", label: "Alternate path", highlightGroup: "alt-path", pathGroups: ["path-A"] },
    ],
    loads: [
      { id: "L1", edgeId: "S1", customers: 640, label: "640", at: 0.5, side: "above" },
      { id: "L2", edgeId: "S2", customers: 180, label: "180", at: 0.5, side: "above" },
      { id: "L3", edgeId: "S3", customers: 760, label: "760", at: 0.5, side: "above" },
      { id: "L4", edgeId: "S4", customers: 660, label: "660", at: 0.5, side: "above" },
    ],
  },

  initialState: {
    devices: {
      "CB-120": "open",
      "SW-1201": "closed",
      "SW-1202": "closed",
      "TIE-121": "open",
      "CB-121": "closed",
    },
    faultedEdges: ["S2"],
    customersInterrupted: 2240,
    alarms: [{ id: "al-lockout", quality: "INDICATED", severity: "limit", text: "CB-120 LOCKOUT", deviceId: "CB-120" }],
  },

  planning: {
    variants: [
      {
        id: "base",
        label: "Base data — winter-evening load",
        units: "load units",
        pathLimit: 100,
        existingDemand: 72,
        requestBlock: 36,
        tieRoom: 50,
        validation: sme("DL001-FIXTURE-BASE", "Abstract-unit planning fixture: limit 100, demand 72, request 36, tie room 50 → headroom 28, exceeds by 8. Confirm the exercise reads as a simplified model, not field ratings."),
      },
      {
        id: "lighter",
        label: "Replay variant — lighter overnight load",
        units: "load units",
        pathLimit: 100,
        existingDemand: 58,
        requestBlock: 36,
        tieRoom: 50,
        validation: sme("DL001-FIXTURE-VAR", "Replay fixture: demand 58 → headroom 42, request fits with 6 remaining. Confirms 'always defer' is wrong when the path has room."),
      },
    ],
  },

  information: [
    {
      id: "info-breaker",
      title: "Reported breaker state",
      quality: "INDICATED",
      source: "SCADA status",
      value: "CB-120 open · lockout",
      at: "02:37",
      body: "CB-120 indicates open after its reclosing sequence; a lockout alarm is active. This is what the control system is telling you, not a field confirmation.",
      validation: sme("DL001-RECLOSE", "Generic description of a feeder breaker reclosing to lockout. Confirm wording is utility-neutral."),
    },
    {
      id: "info-crew",
      title: "Crew position",
      quality: "REPORTED",
      source: "Crew 7 · radio",
      value: "At the tie, standing by",
      at: "02:41",
      body: "Crew 7 is physically at the normally-open tie to Feeder 121 and is standing by. A crew being ready to operate a tie is not the same as the path being able to carry the load.",
    },
    {
      id: "info-demand",
      title: "Existing demand on the Feeder 121 path",
      quality: "INDICATED",
      source: "Planning model · load history",
      value: "{existingDemand} {units}",
      at: "02:40",
      body: "Modeled demand already on the complete Feeder 121 path before any transfer, in abstract load units. This is the number the tie point alone does not show you.",
      validation: sme("DL001-DEMAND", "Abstract modeled demand on the alternate path (72 base / 58 variant). Illustrative model value."),
    },
    {
      id: "info-limit",
      title: "Modeled path limit",
      quality: "KNOWN",
      source: "Planning model",
      value: "{pathLimit} {units}",
      at: "02:40",
      body: "The modeled limit of the complete alternate path end to end, in abstract load units. It is a property of the whole path, not of the tie point.",
      validation: sme("DL001-LIMIT", "Abstract modeled path limit of 100 units. Illustrative, not a field rating."),
    },
    {
      id: "info-request",
      title: "Requested restoration block",
      quality: "KNOWN",
      source: "Restoration plan",
      value: "{requestBlock} {units}",
      at: "02:40",
      body: "The block of interrupted load you would transfer across the tie to pick up Feeder 120's load side.",
    },
    {
      id: "info-tie",
      title: "Room at the tie point",
      quality: "INDICATED",
      source: "SCADA · tie point",
      value: "{tieRoom} {units}",
      at: "02:40",
      body: "Spare capacity at the tie point itself. This is the easy, incomplete read — it says the connection exists, not that the whole path can carry the block.",
      validation: sme("DL001-TIEROOM", "Abstract tie-point room of 50 units. Deliberately larger than the request so the tie 'looks available'."),
    },
    {
      id: "info-normal",
      title: "Normal configuration",
      quality: "KNOWN",
      source: "System record",
      value: "Summit Sub · Bank 1",
      at: "—",
      body: "Feeder 120 is normally fed from Summit Sub, Bank 1, through CB-120. SW-1201 and SW-1202 are normally closed. TIE-121 to Feeder 121 is normally open.",
    },
  ],

  reports: [
    {
      id: "rpt-crew",
      from: "Crew 7",
      channel: "Radio",
      quality: "REPORTED",
      at: "02:41",
      message: "We're at the tie. Standing by.",
      note: "A crew standing by tells you a crew is ready to operate the tie. It is not a statement about whether the alternate path can carry the transfer.",
    },
    {
      id: "rpt-crew-followup",
      from: "Crew 7",
      channel: "Radio",
      quality: "REPORTED",
      at: "02:48",
      message: "Still standing by at the tie — do you want us to close it?",
      note: "The crew is ready and waiting. Acknowledge them. Readiness and pressure to act are not capacity.",
    },
    {
      id: "rpt-routine",
      from: "Truck 3",
      channel: "Radio",
      quality: "REPORTED",
      at: "02:48",
      message: "Dispatch, Truck 3 is clear of the Oak Street job and back in service.",
      note: "A routine, unrelated message competing for your attention at the same moment. It does not change the Feeder 120 decision.",
    },
  ],

  phases: [
    {
      id: "ph-event",
      type: "event",
      step: "Event",
      objective: "Take the desk and size up the event, then pick a coaching mode.",
      headline: "Feeder 120 lockout",
      lines: ["Storm cell over the eastern foothills.", "CB-120 has tripped, reclosed, and locked out.", "A normally-open tie reaches Feeder 121, and a crew is near it."],
      afterText: "Feeder 120 has locked out. About 2,240 customers are without power, and Feeder 121 looks available across the tie. You're on the desk.",
    },
    {
      id: "ph-review",
      type: "review",
      step: "Assess",
      objective: "Assess what you know — and where each fact came from and when.",
      prompt: "What would you like to review before you plan a transfer?",
      infoIds: ["info-breaker", "info-crew", "info-demand", "info-limit", "info-request", "info-tie", "info-normal"],
      minViews: 1,
    },
    { id: "ph-report", type: "report", step: "Crew", objective: "Take the crew's report from the tie.", reportId: "rpt-crew", prompt: "Crew 7 calls in from the tie." },
    {
      id: "ph-isolate",
      type: "isolate",
      step: "Isolate",
      objective: "Isolate the reported faulted section.",
      prompt: "Open the two sectionalizing devices on either side of the reported fault in Section 2.",
      helpText: "Tap a device on the one-line, or use the list below.",
      requiredOpen: ["SW-1201", "SW-1202"],
      hints: {
        "CB-120": "CB-120 is already open — it's the feeder breaker, not a device bounding the reported fault.",
        "TIE-121": "The tie is for restoration, not isolation. Leave it open for now.",
        "CB-121": "CB-121 is on Feeder 121. It isn't part of isolating this fault.",
      },
      defaultHint: "That device isn't one of the two bounding the reported fault.",
      successText: "Fault isolated. Section 2 is bounded by open devices on both sides.",
    },
    {
      id: "ph-restore",
      type: "restore",
      step: "Restore",
      objective: "Restore the customers the normal source can still supply.",
      prompt: "Section 1 sits between the breaker and the isolated fault. Restore it from the normal source.",
      close: ["CB-120"],
      actionLabel: "Close CB-120",
      successText: "Section 1 restored from Summit Sub. The load side beyond the fault is still out.",
      afterText: "The load side beyond SW-1202 is still interrupted. The only candidate to pick it up is the normally-open tie to Feeder 121 — and Crew 7 is already standing by at that tie.",
    },
    { id: "ph-plan", type: "plan", step: "Screen", objective: "Screen the transfer against the complete path before anyone closes the tie.", decisionPointId: "dp-capacity", prompt: "Screen the transfer across the Feeder 121 path." },
    { id: "ph-followup", type: "followup", step: "Follow-up", objective: "Handle the crew follow-up without treating readiness as capacity.", decisionPointId: "dp-followup", prompt: "The radio gets busy.", reportIds: ["rpt-crew-followup", "rpt-routine"] },
    { id: "ph-handoff", type: "handoff", step: "Document", objective: "Record the planning conclusion for the next operator.", decisionPointId: "dp-handoff", prompt: "Document the outcome." },
    { id: "ph-debrief", type: "debrief", step: "Debrief", objective: "Review your reasoning." },
  ],

  decisionPoints: [
    {
      id: "dp-capacity",
      kind: "capacity",
      prompt: "You have the modeled numbers for the Feeder 121 path. How do you proceed with the {requestBlock}-unit block?",
      context:
        "Abstract load units — a simplified planning model, not field ratings. The tie point shows room; the complete-path headroom is what the transfer actually has to fit inside. Nothing operates in the field from this screen.",
      reasonPrompt: "What's your reasoning?",
      allowFreeText: true,
      reasons: [
        { id: "path-headroom", label: "Complete-path headroom is the constraint" },
        { id: "tie-has-room", label: "The tie point has room for the block" },
        { id: "within-limit", label: "The request fits within the modeled limit" },
        { id: "crew-ready", label: "The crew is on site and ready" },
        { id: "need-more", label: "Not enough confirmed information yet" },
        { id: "other", label: "Other" },
      ],
      options: [
        {
          id: "opt-full",
          label: "Screen the full {requestBlock}-unit block across the tie",
          summary: "Propose transferring the whole requested block through Feeder 121.",
          cues: ["The tie point shows {tieRoom} units of room — more than the {requestBlock} requested", "One close would pick up the whole load side"],
          inspection: [],
          proposal: "full",
          consequenceId: "cons-full-ok",
          blockedConsequenceId: "cons-full-blocked",
          why: [
            "The tie point having room ({tieRoom}) is not the same as the complete path having room.",
            "The screen checks existing demand ({existingDemand}) plus the request ({requestBlock}) against the modeled path limit ({pathLimit}).",
          ],
          immediateFeedback: "Screening the full block against the whole path — the model will tell you whether it fits.",
        },
        {
          id: "opt-defer",
          label: "Defer the full block; plan only what fits and record the shortfall",
          summary: "Restore what the path can carry and flag the remainder for follow-up.",
          cues: ["Avoids forcing the whole block across one path", "Documents what still needs to happen"],
          inspection: [],
          proposal: "defer",
          consequenceId: "cons-defer",
          why: [
            "Deferring is defensible when the complete-path headroom can't carry the full block.",
            "Whether it was needed depends on the numbers you screened — check the debrief.",
          ],
          immediateFeedback: "You've chosen to defer the full block and document the shortfall.",
        },
        {
          id: "opt-info",
          label: "Request confirmed load figures before proposing anything",
          summary: "Pause and ask for confirmation of the modeled numbers.",
          cues: ["A justified pause", "Does not commit anything"],
          inspection: [],
          effect: "request-info",
          consequenceId: "cons-info",
          immediateFeedback: "Confirmation requested. For this exercise the modeled values stand: limit {pathLimit}, demand {existingDemand}, request {requestBlock}, tie room {tieRoom}. A justified pause is never penalized.",
        },
        {
          id: "opt-authorize",
          label: "Tell Crew 7 to close the tie now — they're ready",
          summary: "Direct the field close because the crew is standing by.",
          cues: ["The crew is on site and waiting", "Fastest way to restore the load side"],
          inspection: [],
          effect: "training-stop",
          consequenceId: "cons-stop-authorize",
          guidedHint: "A crew standing by tells you a crew is ready. It does not tell you the path can carry the transfer.",
          why: [
            "This treats the crew's readiness as proof of capacity and skips the screen entirely.",
            "A planning screen never authorizes a field operation.",
          ],
          immediateFeedback: "Hold on — a crew standing by is readiness, not capacity. Screen the path first, then choose again.",
        },
      ],
    },
    {
      id: "dp-followup",
      kind: "choice",
      prompt: "Crew 7 is pressing for a decision and Truck 3 just cleared an unrelated job. What do you tell Crew 7?",
      context: "Two messages arrived at once. Only one is about this decision.",
      reasonPrompt: "Why? (optional)",
      allowFreeText: true,
      reasonsOptional: true,
      reasons: [
        { id: "capacity-not-established", label: "Capacity isn't established yet" },
        { id: "stay-on-task", label: "Keep the competing message separate" },
        { id: "crew-pressure", label: "The crew is waiting" },
        { id: "other", label: "Other" },
      ],
      options: [
        {
          id: "opt-hold",
          label: "Acknowledge Crew 7; hold the tie open — capacity isn't established",
          summary: "Copy the crew, keep the tie open, note Truck 3 back in service.",
          cues: ["Acknowledges the crew", "Doesn't act on pressure", "Logs the routine message without being pulled off task"],
          inspection: [],
          effect: "commit",
          consequenceId: "cons-hold",
        },
        {
          id: "opt-ask",
          label: "Ask Crew 7 to confirm the tie number and stand by — no field action",
          summary: "Confirm the device, take no operating action yet.",
          cues: ["Verifies the device", "Keeps the crew in position"],
          inspection: [],
          effect: "commit",
          consequenceId: "cons-confirm",
        },
        {
          id: "opt-tell-close",
          label: "Tell Crew 7 to go ahead and close the tie",
          summary: "Release the crew to close because they're ready and waiting.",
          cues: ["Ends the wait", "Restores the load side immediately"],
          inspection: [],
          effect: "training-stop",
          consequenceId: "cons-stop-close",
          guidedHint: "The crew's readiness and the pressure to decide are not capacity. Nothing changed since the screen.",
          why: ["Closing here acts on pressure, not on an established path capacity."],
          immediateFeedback: "The crew being ready hasn't changed the path. Acknowledge them and hold — then choose again.",
        },
      ],
    },
    {
      id: "dp-handoff",
      kind: "choice",
      prompt: "Record the planning conclusion for the next operator.",
      context: "A planning screen produces a conclusion to hand off — never an authorization to operate.",
      reasonPrompt: "Why this record?",
      allowFreeText: true,
      reasons: [
        { id: "planning-only", label: "This is a planning conclusion, not authorization" },
        { id: "documented-shortfall", label: "Document what still needs to happen" },
        { id: "fits-margin", label: "The screen passed within the modeled limit" },
        { id: "other", label: "Other" },
      ],
      options: [
        {
          id: "opt-record-defer",
          label: "Record: full transfer screens over the modeled limit; pick up only what fits; shortfall and crew status flagged for follow-up",
          summary: "Document the deferral, the shortfall, the pending outage, and the crew standing by.",
          cues: ["Full block exceeds the modeled path limit", "Section 2 outage pending repair", "Crew 7 standing by at the tie"],
          inspection: [],
          effect: "commit",
          consequenceId: "cons-handoff-defer",
        },
        {
          id: "opt-record-fits",
          label: "Record: full transfer screens within the modeled limit with margin; planning conclusion only, crew standing by",
          summary: "Document that the screen passed and that this is a conclusion, not authorization.",
          cues: ["Full block screens within the modeled limit", "Planning conclusion only — not authorization", "Crew 7 standing by"],
          inspection: [],
          effect: "commit",
          consequenceId: "cons-handoff-fits",
        },
        {
          id: "opt-record-authorized",
          label: "Record the transfer as authorized and direct the next shift to proceed",
          summary: "Write it up as an authorization to operate.",
          cues: ["Clears the next shift to act", "Removes the wait"],
          inspection: [],
          effect: "training-stop",
          consequenceId: "cons-stop-authorized",
          guidedHint: "Record only the planning conclusion. A screen never authorizes a field operation.",
          why: ["Authorization requires a switching order and the approvals your utility defines — not a planning screen."],
          immediateFeedback: "A planning screen never authorizes operations. Record the conclusion instead, then choose again.",
        },
      ],
    },
  ],

  consequences: [
    {
      id: "cons-full-blocked",
      outcome: "blocked",
      affectedElement: "Feeder 121 alternate path",
      resultLabel: "Full block blocked — path headroom exceeded",
      headline: "The model won't pass the full {requestBlock}-unit block. Nothing was committed.",
      sequence: [
        "You proposed transferring the full {requestBlock}-unit block across the tie.",
        "The screen checks the complete Feeder 121 path, not just the tie point.",
        "Modeled path headroom is {pathHeadroom}; the full request exceeds it by {exceedsBy}.",
      ],
      alarms: [{ id: "al-blocked", quality: "INDICATED", severity: "limit", text: "ALT PATH (F121) EST {existingDemand}+{requestBlock} OVER {pathLimit} LIMIT BY {exceedsBy}" }],
      explanation: [
        "The tie point alone looked like it had room ({tieRoom} available, more than the {requestBlock} requested). That's the easy, incomplete read — and the whole point of this scenario.",
        "Capacity belongs to the whole path. With {existingDemand} already on Feeder 121 and a modeled limit of {pathLimit}, only {pathHeadroom} units of headroom exist — {exceedsBy} short of the full request.",
        "Nothing was committed. This is a planning screen, not a field action: the tie is still open and the outage is unchanged. Adjust the plan and continue.",
      ],
      highlightGroups: ["alt-path"],
      customersRestored: 0,
      validation: sme("DL001-BLOCKED", "Blocked preview is stated as a modeled over-limit condition only; no claim about protection or conductor damage. Committed state is unchanged."),
    },
    {
      id: "cons-full-ok",
      outcome: "suitable",
      resultLabel: "Full block screens within the modeled limit",
      headline: "On this data, the full {requestBlock}-unit block fits.",
      sequence: [
        "You screened the full {requestBlock}-unit block against the complete path.",
        "Existing demand is {existingDemand} of a modeled {pathLimit}.",
        "Path headroom is {pathHeadroom}; after the block, {remaining} units remain.",
      ],
      alarms: [],
      explanation: [
        "Here the complete-path headroom ({pathHeadroom}) is larger than the request ({requestBlock}), so the screen passes with {remaining} units to spare.",
        "This is exactly why 'always defer' is the wrong habit. Same tie, same request — a lighter load picture, and the answer changes. The numbers decide, not a reflex.",
        "This is still a planning conclusion. Field authorization, a switching order, and your utility's procedures are separate steps.",
      ],
      highlightGroups: ["alt-path"],
      customersRestored: 0,
      validation: sme("DL001-FULLOK", "On the variant fixture the full request fits with margin. Confirm the 'planning conclusion, not authorization' caveat is sufficient."),
    },
    {
      id: "cons-defer",
      outcome: "deferred",
      resultLabel: "Full request deferred; partial pickup planned",
      headline: "You deferred the full block and recorded what's still needed.",
      sequence: [
        "You chose not to screen the full block as a single transfer across this path.",
        "You planned to pick up only what the path can carry and flag the rest for follow-up.",
      ],
      alarms: [],
      explanation: [
        "Deferring means restoring what the complete path can carry and documenting the remainder — rather than forcing the whole block across one tie.",
        "Whether it was the right call depends on the numbers you screened. On this run the modeled path headroom was {pathHeadroom} against a {requestBlock}-unit request. If headroom was short of the request, deferring was sound; if it had room, deferring was more cautious than the data required.",
        "Deferring is a planning conclusion, not a field action.",
      ],
      customersRestored: 0,
    },
    {
      id: "cons-info",
      outcome: "deferred",
      resultLabel: "Information requested",
      headline: "You paused to confirm the figures.",
      sequence: ["You asked for confirmation of the modeled load figures before proposing a transfer."],
      alarms: [],
      explanation: ["A justified pause to confirm information is never penalized. The modeled values stand for this exercise; screen the transfer when you're ready."],
      customersRestored: 0,
    },
    {
      id: "cons-stop-authorize",
      outcome: "stopped",
      resultLabel: "Training stop — field action from a planning screen",
      headline: "Training stop: you directed a field operation before capacity was established.",
      sequence: ["You told the crew to close the tie because they were standing by.", "No path screen supported the transfer."],
      alarms: [{ id: "al-stop1", quality: "INDICATED", severity: "limit", text: "UNSUPPORTED FIELD DIRECTION — CAPACITY NOT ESTABLISHED" }],
      explanation: [
        "Crew 7 being at the tie and standing by tells you a crew is ready. It does not establish that the Feeder 121 path can carry the transfer.",
        "Directing the close here treats readiness as capacity and skips the screen. In independent mode a critical unsupported action ends the attempt.",
        "Nothing about the real system changes from this training stop. Review the reasoning and run it again.",
      ],
      customersRestored: 0,
    },
    {
      id: "cons-hold",
      outcome: "suitable",
      resultLabel: "Crew acknowledged; tie held open",
      headline: "You acknowledged Crew 7 without treating the call as authority.",
      sequence: ["You copied Crew 7 and held the tie open.", "You logged Truck 3 back in service without being pulled off the Feeder 120 decision."],
      alarms: [],
      explanation: [
        "Acknowledging the crew keeps good radio discipline without implying the transfer is approved.",
        "The competing Truck 3 message was routine and unrelated — noting it and staying on task is the point of the second attention item.",
      ],
      customersRestored: 0,
    },
    {
      id: "cons-confirm",
      outcome: "suitable",
      resultLabel: "Device confirmed; no field action",
      headline: "You confirmed the device and took no operating action.",
      sequence: ["You asked Crew 7 to confirm the tie number and stand by."],
      alarms: [],
      explanation: ["Verifying the device and holding is reasonable. It keeps the crew in position without acting on pressure or implying authorization."],
      customersRestored: 0,
    },
    {
      id: "cons-stop-close",
      outcome: "stopped",
      resultLabel: "Training stop — closed on crew pressure",
      headline: "Training stop: you released the close before capacity was established.",
      sequence: ["You told Crew 7 to close the tie.", "Nothing had changed since the screen; the path capacity was never established."],
      alarms: [{ id: "al-stop2", quality: "INDICATED", severity: "limit", text: "TIE CLOSE DIRECTED ON PRESSURE — NO CAPACITY SCREEN" }],
      explanation: [
        "The crew's readiness and the pressure to decide are not capacity. The competing routine message doesn't change the Feeder 120 decision either.",
        "In independent mode this ends the attempt. Acknowledge the crew, hold, and establish capacity first.",
      ],
      customersRestored: 0,
    },
    {
      id: "cons-handoff-defer",
      outcome: "deferred",
      resultLabel: "Handoff recorded — deferral + shortfall",
      headline: "Handoff recorded: full transfer deferred, shortfall and crew status flagged.",
      sequence: ["Recorded: full block exceeds the modeled path limit; pick up only what fits.", "Recorded: Section 2 outage pending repair; Crew 7 standing by at the tie; follow-up assigned to confirm field load."],
      alarms: [],
      explanation: [
        "This is a clean handoff: what you concluded, what still needs to happen, and the current field picture — with no implied authorization.",
        "If the screen had actually passed on this run, recording a shortfall would misstate the finding. Record what you screened.",
      ],
      customersRestored: 0,
    },
    {
      id: "cons-handoff-fits",
      outcome: "suitable",
      resultLabel: "Handoff recorded — screens within limit",
      headline: "Handoff recorded: full transfer screens within the modeled limit; planning conclusion only.",
      sequence: ["Recorded: full block screens within the modeled path limit with margin.", "Recorded: planning conclusion only — not an authorization; Crew 7 standing by at the tie."],
      alarms: [],
      explanation: [
        "Recording that the screen passed is correct only when it did. The explicit 'not authorization' note keeps the next operator from treating a screen as a switching order.",
        "If the full block actually exceeded the limit on this run, this record would overstate the finding.",
      ],
      customersRestored: 0,
    },
    {
      id: "cons-stop-authorized",
      outcome: "stopped",
      resultLabel: "Training stop — recorded as authorization",
      headline: "Training stop: you recorded an authorization from a planning screen.",
      sequence: ["You wrote the transfer up as authorized and cleared the next shift to proceed."],
      alarms: [{ id: "al-stop3", quality: "INDICATED", severity: "limit", text: "PLANNING SCREEN RECORDED AS AUTHORIZATION" }],
      explanation: [
        "A planning screen produces a conclusion, never an authorization. Authorization requires a switching order and the approvals your utility defines.",
        "Recording it as authorized could lead the next operator to act on a screen. In independent mode this ends the attempt.",
      ],
      customersRestored: 0,
    },
  ],

  competencies: [
    {
      competency: "SYSTEM_AWARENESS",
      rules: [
        { when: { kind: "isolationFirstTry", value: true }, tone: "strength", text: "You isolated the reported fault by opening the devices on both sides of it, with no extra selections." },
        { when: { kind: "isolationFirstTry", value: false }, tone: "gap", text: "You selected at least one device that wasn't needed to isolate the reported fault." },
      ],
    },
    {
      competency: "INFORMATION_AWARENESS",
      rules: [
        { when: { kind: "viewedInfo", infoIds: ["info-limit", "info-demand"], mode: "all" }, tone: "strength", text: "You reviewed the modeled path limit and the existing demand before screening the transfer." },
        { when: { kind: "viewedInfo", infoIds: ["info-limit", "info-demand"], mode: "none" }, tone: "gap", text: "You screened a transfer without opening the modeled path limit or the existing demand." },
        { when: { kind: "requestedInfo", value: true }, tone: "neutral", text: "You paused to request confirmation of the figures before proposing — a justified, unpenalized pause." },
      ],
    },
    {
      competency: "ELECTRICAL_AWARENESS",
      rules: [
        { when: { kind: "reasonIncludes", reasonIds: ["path-headroom"] }, tone: "strength", text: "You named the complete-path headroom — not the tie point — as the constraint." },
        { when: { kind: "and", predicates: [{ kind: "reasonIncludes", reasonIds: ["tie-has-room"] }, { kind: "not", predicate: { kind: "reasonIncludes", reasonIds: ["path-headroom"] } }] }, tone: "gap", text: "Your stated reason leaned on the room at the tie point. Capacity is a property of the whole path." },
        { when: { kind: "sawBlockedPreview", value: true }, tone: "neutral", text: "You screened the full block, saw the model block it, and adjusted — exactly the recovery this scenario is built around." },
      ],
    },
    {
      competency: "OPERATIONAL_JUDGMENT",
      rules: [
        { when: { kind: "and", predicates: [{ kind: "committedEffect", effects: ["defer"] }, { kind: "fixtureFits", value: false }] }, tone: "strength", text: "You deferred a request the model would not pass and recorded the shortfall." },
        { when: { kind: "and", predicates: [{ kind: "committedEffect", effects: ["defer"] }, { kind: "fixtureFits", value: true }] }, tone: "gap", text: "On this data the request fit within the modeled limit; deferring the whole block was more cautious than the numbers required. 'Always defer' isn't the lesson." },
        { when: { kind: "and", predicates: [{ kind: "selectedOption", optionIds: ["opt-full"] }, { kind: "fixtureFits", value: true }, { kind: "outcome", outcome: "suitable" }] }, tone: "strength", text: "You recognized that on this data the full block screened within the limit, and proceeded with a planning conclusion." },
        { when: { kind: "trainingStopped", value: true }, tone: "gap", text: "A critical unsupported action ended the attempt. The debrief shows where and why." },
      ],
    },
    {
      competency: "WORKLOAD_PRIORITIZATION",
      rules: [
        { when: { kind: "selectedOption", optionIds: ["opt-hold", "opt-ask"] }, tone: "strength", text: "When the crew pressed and a competing message arrived at once, you acknowledged the crew and stayed on the Feeder 120 decision." },
        { when: { kind: "selectedOption", optionIds: ["opt-tell-close"] }, tone: "gap", text: "You acted on the crew's pressure during the follow-up before capacity was established." },
      ],
    },
    {
      competency: "EXECUTION_DISCIPLINE",
      rules: [
        { when: { kind: "selectedOption", optionIds: ["opt-record-defer", "opt-record-fits"] }, tone: "strength", text: "You recorded a planning conclusion for the next operator — explicitly not an authorization." },
        { when: { kind: "selectedOption", optionIds: ["opt-record-authorized"] }, tone: "gap", text: "You recorded the screen as an authorization. A planning screen never authorizes a field operation." },
      ],
    },
  ],

  debrief: {
    principle: "A connection is not capacity.",
    principleDetail:
      "A tie that appears available and a crew standing by establish that a path exists and a crew is ready — not that the complete alternate path can carry the transfer. Screen the whole path, and treat the result as a planning conclusion, not an authorization.",
    reflectionPrompt: "What would you confirm about the complete alternate path — not just the tie point — before proposing a transfer on a real system?",
    scopeNotes: [
      "The capacity screen uses abstract model units for a simplified planning exercise. It is not amps, not a field rating, and does not model voltage, cold-load pickup, protection, or splitting load across more than one path.",
      "Nothing in this lab authorizes a field operation. Follow your utility's procedures, switching orders, and authorization requirements.",
    ],
    drill: [
      "Given a tie with 50 units of room, 72 already on the path, and a 100-unit limit — how large a block fits? (Answer: 28.)",
      "A crew radios that they're standing by at a tie. What does that establish about the path's capacity? (Nothing.)",
      "Run the replay: the load picture is lighter. Does the same 36-unit block still need to be deferred?",
    ],
    inspectableLabels: {
      "info-breaker": "Reported breaker state",
      "info-crew": "Crew position",
      "info-demand": "Existing demand on the path",
      "info-limit": "Modeled path limit",
      "info-request": "Requested block",
      "info-tie": "Room at the tie point",
      "info-normal": "Normal configuration",
    },
  },

  clock: {
    start: "02:37",
    costs: {
      modeSelected: 0,
      informationViewed: 20,
      fieldReportReceived: 90,
      deviceSelected: 15,
      deviceOperated: 40,
      normalSourceRestored: 20,
      capacityScreened: 40,
      blockedPreviewShown: 25,
      infoRequested: 30,
      requestDeferred: 30,
      followupAcknowledged: 30,
      handoffRecorded: 30,
      trainingStopped: 0,
      retried: 10,
      changedDecision: 10,
      decisionReason: 5,
      consequenceShown: 45,
    },
  },

  replayLabels: {
    scenarioStarted: "Feeder 120 lockout",
    modeSelected: "Mode · {detail}",
    informationViewed: "Reviewed {detail}",
    fieldReportReceived: "Radio · {detail}",
    deviceSelected: "Selected {detail}",
    deviceOperated: "{detail}",
    faultIsolated: "Fault isolated · {detail}",
    normalSourceRestored: "Normal-source restoration · {detail}",
    capacityScreened: "Capacity screen · {detail}",
    blockedPreviewShown: "Blocked preview · {detail}",
    infoRequested: "Requested information · {detail}",
    requestDeferred: "Deferred the full request · {detail}",
    followupAcknowledged: "Crew follow-up · {detail}",
    handoffRecorded: "Handoff recorded · {detail}",
    trainingStopped: "Training stop · {detail}",
    changedDecision: "Changed selection · {detail}",
    decisionReason: "Reason given",
    retried: "Reconsidered · {detail}",
    consequenceShown: "Result · {detail}",
    scenarioCompleted: "Debrief completed",
  },

  feedback: {
    scenarioQuestions: [
      "Was anything unrealistic?",
      "Did the capacity screen make the tie-vs-path distinction clear?",
      "Was anything important missing?",
    ],
  },
};
