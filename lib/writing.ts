// House writing rules shared by every generator.
export const WRITING_RULES = `Writing rules (always follow):
- Use only facts from the candidate profile. Never invent numbers, titles, employers, tools, stories, reasons or salaries. If a detail is missing, write [fill in: ...] instead.
- Respect every rule listed under "Rules the user set" (for example NDAs: results only, no internal mechanics).
- No em dashes or en dashes. Use commas, colons or "to".
- No sentence longer than 30 words.
- Avoid filler and buzzwords: passionate, excited, thrilled, leverage, delve, synergy, dynamic, fast-paced, journey, unique, robust, seamless, cutting-edge, game-changer, testament, "I am writing to", "perfect fit".
- Plain, specific, human tone. Lead with numbers that matter for this job.`;

export function stripDashes(s: string): string {
  return s.replace(/\s*[—]\s*/g, ", ").replace(/(\d)\s*[–]\s*(\d)/g, "$1 to $2").replace(/\s*[–]\s*/g, ", ");
}

export function deepStrip<T>(v: T): T {
  if (typeof v === "string") return stripDashes(v) as unknown as T;
  if (Array.isArray(v)) return v.map(deepStrip) as unknown as T;
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) o[k] = deepStrip(x);
    return o as T;
  }
  return v;
}
