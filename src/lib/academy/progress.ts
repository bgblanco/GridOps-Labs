/**
 * GridOps Academy progress — device-only, versioned, isolated from simulator saves.
 *
 * Completion is stored in the visitor's own browser under a versioned key and is
 * never transmitted. If storage is denied (private mode, sandbox), an in-memory
 * fallback keeps the session working. This is NOT certification or an assessment
 * of employment suitability — only which free lessons a visitor has finished.
 */

const KEY = "gridops.academy.v1";
/** Separate from the simulator's own keys, so clearing one never touches the other. */

export interface AcademyProgress {
  completed: string[]; // lesson/exercise ids
}

let memory: AcademyProgress = { completed: [] };

function read(): AcademyProgress {
  if (typeof window === "undefined") return { completed: [] };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...memory };
    const parsed = JSON.parse(raw) as AcademyProgress;
    return { completed: Array.isArray(parsed.completed) ? parsed.completed.filter((x) => typeof x === "string") : [] };
  } catch {
    return { ...memory };
  }
}

function write(p: AcademyProgress): void {
  memory = p;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage denied — in-memory fallback already holds it for this session */
  }
}

export function getCompleted(): string[] {
  return read().completed;
}

export function isComplete(id: string): boolean {
  return read().completed.includes(id);
}

/** Mark complete only after the learning activity + feedback — never on page view. */
export function markComplete(id: string): string[] {
  const p = read();
  if (!p.completed.includes(id)) p.completed = [...p.completed, id];
  write(p);
  return p.completed;
}

export function resetProgress(): void {
  write({ completed: [] });
}
