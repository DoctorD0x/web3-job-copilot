import { structured, FAST_MODEL, langName } from "@/lib/ai";
import { cvToText, type CVT } from "@/lib/cv";
import { WORK_AUTH_TEXT, type PrefsT } from "@/lib/prefs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { moledaoDescription } from "@/lib/sources/boards";

type Job = { id: string; company: string; title: string; location: string | null; remote: boolean | null; description: string | null; salary: string | null; category: string; country: string | null };

const DEFAULT_ROLE = ["marketing", "growth", "community", "kol", "influencer", "partner", "business development", "bd", "customer", "support", "success", "operations", "social", "content", "brand", "ambassador", "affiliate", "campaign", "acquisition", "ecosystem", "社区", "市场", "商务", "运营"];
const APAC = /asia|apac|hong kong|singapore|vietnam|malaysia|thailand|philippines|indonesia|taiwan|japan|korea|dubai/i;

export function roleWords(cv: CVT, prefs: PrefsT): string[] {
  const own = [...cv.targetRoles, ...prefs.keywords].flatMap((r) => r.toLowerCase().split(/[,/|]| and /)).map((s) => s.trim()).filter((s) => s.length > 2);
  return [...new Set([...own, ...DEFAULT_ROLE])];
}

export function passesFilter(j: Job, prefs: PrefsT, words: string[]): boolean {
  if (!prefs.tracks.includes(j.category as "web3")) return false;
  const loc = j.location || "";
  const market =
    (prefs.markets.includes("CA") && j.country === "CA") ||
    (prefs.markets.includes("VN") && j.country === "VN") ||
    (prefs.markets.includes("APAC") && (["VN", "HK", "SG"].includes(j.country || "") || APAC.test(loc))) ||
    (prefs.markets.includes("REMOTE") && !!j.remote);
  if (!market) return false;
  const t = j.title.toLowerCase();
  if (/\b(engineer|developer|scientist|counsel|accountant|auditor|designer)\b/.test(t) && !/growth|marketing|community/.test(t)) return false;
  return words.some((w) => (w.length <= 3 ? new RegExp(`\\b${w}\\b`, "i").test(t) : t.includes(w)));
}

type Scored = { job_id: string; score: number; verdict: string; reasons: string[]; gaps: string[] };

export async function scoreJobs(cv: CVT, prefs: PrefsT, jobs: Job[], lang: "vi" | "en"): Promise<Scored[]> {
  const out: Scored[] = [];
  for (let i = 0; i < jobs.length; i += 8) {
    const batch = jobs.slice(i, i + 8);
    const list = batch.map((j) => `### job_id: ${j.id}\n${j.title} at ${j.company} | ${j.location || "?"}${j.remote ? " | remote" : ""} | ${j.category}${j.salary ? " | " + j.salary : ""}\n${(j.description || "(no description; judge from title, company and location)").slice(0, 1800)}`).join("\n\n");
    const r = await structured<{ results: Scored[] }>({
      model: FAST_MODEL,
      maxTokens: 3500,
      name: "fit_scores",
      system: `You are a strict recruiter scoring how well a candidate fits each job. Score 0 to 100:
90+: meets every must-have with proof. 75 to 89: strong, one small gap. 50 to 74: plausible, real gaps. 30 to 49: stretch. Below 30: wrong field, level or location.
Hard rules:
- Location and work rights matter. If the job is in Canada and not remote, and the candidate is not authorized to work in Canada, cap the score at 45 and say so in gaps, unless the post says it sponsors visas.
- Language requirements matter (e.g. native Chinese, French for Quebec roles). Cap at 40 if the candidate lacks a required language.
- Seniority mismatch of more than one level: cap at 50.
- Traditional (non-crypto) roles: judge transferable skills fairly (community, partnerships, campaigns, KOL or influencer work, growth numbers).
Reasons and gaps: max 3 each, short, concrete, each tied to a JD need. Write them in ${langName(lang)}. verdict: one short line in ${langName(lang)}.`,
      prompt: `CANDIDATE\n${cvToText(cv)}\nWork authorization: ${WORK_AUTH_TEXT[prefs.workAuthCA]}\n\nJOBS\n${list}`,
      schema: {
        type: "object",
        properties: {
          results: {
            type: "array",
            items: {
              type: "object",
              properties: {
                job_id: { type: "string" }, score: { type: "integer", minimum: 0, maximum: 100 }, verdict: { type: "string" },
                reasons: { type: "array", items: { type: "string" } }, gaps: { type: "array", items: { type: "string" } },
              },
              required: ["job_id", "score", "verdict", "reasons", "gaps"],
            },
          },
        },
        required: ["results"],
      },
    });
    const ids = new Set(batch.map((b) => b.id));
    out.push(...(r.results || []).filter((x) => ids.has(x.job_id)));
  }
  return out;
}

/** Score up to `limit` unscored, matching jobs for one user. Returns how many were scored. */
export async function scoreForUser(db: SupabaseClient, userId: string, cv: CVT, prefs: PrefsT, lang: "vi" | "en", limit = 24): Promise<number> {
  const since = new Date(Date.now() - 21 * 864e5).toISOString();
  const { data: jobs } = await db.from("jobs").select("id,company,title,location,remote,description,salary,category,country").eq("active", true).gte("scraped_at", since).order("posted_at", { ascending: false, nullsFirst: false }).limit(1500);
  const { data: done } = await db.from("job_matches").select("job_id").eq("user_id", userId).gte("score", 0);
  const seen = new Set((done || []).map((d) => d.job_id));
  const words = roleWords(cv, prefs);
  const todo = (jobs || []).filter((j) => !seen.has(j.id) && passesFilter(j as Job, prefs, words)).slice(0, limit) as Job[];
  if (!todo.length) return 0;
  const scored = await scoreJobs(cv, prefs, todo, lang);
  if (scored.length) {
    await db.from("job_matches").upsert(scored.map((s) => ({ user_id: userId, job_id: s.job_id, score: Math.round(s.score), verdict: s.verdict, reasons: s.reasons.slice(0, 3), gaps: s.gaps.slice(0, 3) })), { onConflict: "user_id,job_id" });
  }
  return scored.length;
}

/** Score the exact jobs a user picked (max 8 per call), whatever the filters say. */
export async function scoreSpecific(db: SupabaseClient, userId: string, cv: CVT, prefs: PrefsT, lang: "vi" | "en", ids: string[]) {
  const { data: jobs } = await db.from("jobs").select("id,company,title,location,remote,description,salary,category,country").in("id", ids.slice(0, 8));
  if (!jobs?.length) return [];
  // Moledao lists come without descriptions; fetch them so a single score is worth reading.
  await Promise.all((jobs as Job[]).map(async (j) => {
    if (j.description || !j.id.startsWith("mole:")) return;
    try { j.description = await moledaoDescription(j.id.slice(5)); } catch { /* score from the title */ }
  }));
  const scored = await scoreJobs(cv, prefs, jobs as Job[], lang);
  if (scored.length) {
    const { error } = await db.from("job_matches").upsert(scored.map((s) => ({ user_id: userId, job_id: s.job_id, score: Math.round(s.score), verdict: s.verdict, reasons: s.reasons.slice(0, 3), gaps: s.gaps.slice(0, 3) })), { onConflict: "user_id,job_id" });
    if (error) throw new Error(`db: ${error.message}`);
  }
  return scored;
}
