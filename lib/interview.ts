export type QSet = {
  brief: { company: string; role: string; interviewer: string; format: string; whatTheyTest: string[] };
  pitch: string;
  questions: { id: string; q: string; category: "intro" | "motivation" | "experience" | "role" | "case" | "behavioral" | "logistics"; why: string; points: string[]; model: string; seconds: number }[];
  ask: string[];
  traps: string[];
};
export type Feedback = { score: number; verdict: string; strengths: string[]; fixes: string[]; missing: string[]; rewrite: string };
