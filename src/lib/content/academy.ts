/**
 * GridOps Academy — "Inside the Control Room" mini-course.
 *
 * Free, beginner-level, original content. One recurring fictional situation
 * (the town of Bell Creek), one objective per lesson, an explanation, a worked
 * or visual example, a question with distinct feedback per answer, retry, and an
 * explicit next step. Edit lessons here; the Academy UI is data-driven.
 *
 * Nothing here is certification, an aptitude test, or employer guidance. The
 * fictional exercises supplement — never replace — approved employer training.
 */

export interface LessonChoice {
  id: string;
  label: string;
  correct: boolean;
  feedback: string;
}

export interface LessonQuestion {
  prompt: string;
  choices: LessonChoice[];
}

export type LessonKind = "reading" | "diagram" | "exercise";

export interface Lesson {
  id: string;
  slug: string;
  n: number;
  kind: LessonKind;
  title: string;
  objective: string;
  /** ~2–4 min read. */
  minutes: number;
  /** Intro / scene-setting paragraphs. */
  intro: string[];
  /** Body sections: heading + paragraphs. */
  body: { heading: string; paragraphs: string[] }[];
  /** Inline question (reading lessons). Diagram/exercise lessons use their own component. */
  question?: LessonQuestion;
  takeaway: string;
  /** Short note shown with the next step. */
  nextStepNote?: string;
}

export const COURSE = {
  id: "inside-the-control-room",
  title: "Inside the Control Room",
  tagline: "A free, beginner-friendly introduction to how a utility control room thinks.",
  summary:
    "Three short lessons set in the fictional town of Bell Creek. You'll learn who does what during an outage, how to read a one-line grid diagram, and how to tell a genuinely new update from a repeat — the core habit operators rely on.",
};

export const lessons: Lesson[] = [
  {
    id: "l1-roles",
    slug: "who-does-what",
    n: 1,
    kind: "reading",
    title: "Who does what when the lights go out?",
    objective: "Separate what someone saw from what the team thinks happened.",
    minutes: 3,
    intro: [
      "It's raining in the fictional town of Bell Creek. A caller says the bakery is dark. A crew passing the library reports that the lights are on there. An apprentice asks whether the storm knocked out the entire neighborhood.",
    ],
    body: [
      {
        heading: "The team",
        paragraphs: [
          "In this example, the coordinator records where each report came from and when. The crew describes what it can directly observe. A technical specialist can help explain what a display is showing. The operator brings those pieces together and communicates what is known and what still needs checking.",
          "Job titles and responsibilities vary from one utility to another — a utility might divide these responsibilities differently. What stays constant is the discipline of separating observation from conclusion.",
        ],
      },
      {
        heading: "Observation vs. inference",
        paragraphs: [
          "An observation is something a person directly saw or a device directly reported: \"the bakery is dark,\" \"the library lights are on.\"",
          "An inference is a conclusion the desk draws from observations: \"the storm caused an outage across Bell Creek.\" Inferences can be reasonable and still be wrong. Good handoffs keep the two clearly labeled.",
        ],
      },
    ],
    question: {
      prompt: "Which sentence belongs in a handoff right now?",
      choices: [
        {
          id: "a",
          label: "“The storm caused an outage across Bell Creek.”",
          correct: false,
          feedback: "The weather is real in this story, but neither the cause nor the extent has been established. That's an inference, not an observation. Try again.",
        },
        {
          id: "b",
          label: "“A caller reports the bakery is dark. A crew reports lights at the library. The extent is unclear.”",
          correct: true,
          feedback: "Yes. This tells the next person what was reported, who reported it, and what is still unknown.",
        },
        {
          id: "c",
          label: "“The library has lights, so the bakery report is wrong.”",
          correct: false,
          feedback: "The reports describe different places. Both observations can be true at once. Try again.",
        },
      ],
    },
    takeaway: "Name the source, the observation, and the open question. Next, use a simple diagram to see why nearby buildings can have different experiences.",
    nextStepNote: "Lesson 2 keeps you in Bell Creek so the next skill follows naturally.",
  },
  {
    id: "l2-diagram",
    slug: "read-a-grid-diagram",
    n: 2,
    kind: "diagram",
    title: "Read your first grid diagram",
    objective: "Recognize what a one-line diagram shows — and what it cannot tell you.",
    minutes: 3,
    intro: [
      "Back in Bell Creek: the bakery and the library sit on the same part of town, but they're fed differently. A one-line diagram helps you see why.",
    ],
    body: [
      {
        heading: "What a one-line diagram is",
        paragraphs: [
          "A one-line diagram draws a network as a single line, even though real circuits have multiple conductors. It's a simplified map — enough to reason about what connects to what, without the clutter of every wire.",
          "In the fictional diagram below, a source feeds a main line (a feeder), which branches to two neighborhoods. A switch sits between them. The legend explains each symbol.",
        ],
      },
      {
        heading: "What it cannot tell you",
        paragraphs: [
          "A diagram shows how the system is drawn — not necessarily its live condition. A switch drawn closed might have been opened in the field. A line shown energized might be dead. The diagram is a starting point for questions, not a statement of current reality.",
          "That's why operators pair the diagram with field reports and displays, and keep asking what has actually been confirmed.",
        ],
      },
    ],
    takeaway: "A one-line diagram simplifies the network so you can reason about connections — but confirm live conditions separately. Next, practice telling a new update from a repeat.",
    nextStepNote: "Lesson 3 is a short interactive you can also share on its own.",
  },
  {
    id: "l3-updates",
    slug: "which-update-is-new",
    n: 3,
    kind: "exercise",
    title: "Can you trust the latest update?",
    objective: "Tell display time from observation time, and spot when a 'new' update is really a repeat.",
    minutes: 4,
    intro: [
      "One more in Bell Creek. Information arrives from several places at once. Before you act on “the latest update,” it pays to ask whether it's genuinely new — and what it actually establishes.",
    ],
    body: [
      {
        heading: "Why this matters",
        paragraphs: [
          "A display can repeat information it received earlier, from the same source. That repeat can look like fresh confirmation when it isn't. And a brand-new observation can be real and still not establish a cause or an equipment state.",
          "Work through the short exercise below. Every choice gets an explanation, and you can retry with the timing changed.",
        ],
      },
    ],
    takeaway: "Distinguish three things: when a display was updated, when something was observed, and whether two reports are truly independent. A repeat is not confirmation.",
    nextStepNote: "When you finish, try the related simulation — notice how the same habit shows up on the desk.",
  },
];

export const getLesson = (slug: string): Lesson | undefined => lessons.find((l) => l.slug === slug);

/**
 * The reusable "Which update is actually new?" dataset. Used in Lesson 3 and on a
 * standalone shareable page. Timestamps can be varied for the retry.
 */
export interface UpdateEvent {
  time: string;
  source: string;
  kind: "display" | "crew";
  text: string;
  /** When the underlying information was last updated (display events). */
  updatedAt?: string;
}

export const updateExerciseVariants: UpdateEvent[][] = [
  [
    { time: "02:10", source: "Screen A", kind: "display", text: "Shows a report for the Oak Street area.", updatedAt: "01:52" },
    { time: "02:11", source: "Screen B", kind: "display", text: "Shows the same report, from the same source.", updatedAt: "01:52" },
    { time: "02:12", source: "Crew 4", kind: "crew", text: "Independent crew message: a neighborhood is dark." },
  ],
  [
    { time: "04:30", source: "Crew 9", kind: "crew", text: "Independent crew message: a neighborhood is dark." },
    { time: "04:33", source: "Screen A", kind: "display", text: "Shows a report for the Oak Street area.", updatedAt: "04:05" },
    { time: "04:34", source: "Screen B", kind: "display", text: "Shows the same report, from the same source.", updatedAt: "04:05" },
  ],
];
