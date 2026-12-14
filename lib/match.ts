import { structured, FAST_MODEL, langName } from "@/lib/ai";
import { cvToText, type CVT } from "@/lib/cv";
import { WORK_AUTH_TEXT, type PrefsT } from "@/lib/prefs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { moledaoDescription } from "@/lib/sources/boards";
import { roleProfile, titleFit } from "@/lib/relevance";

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
  const batches: Job[][] = [];
  for (let i = 0; i < jobs.length; i += 8) batches.push(jobs.slice(i, i + 8));
  // Batches run in parallel so 16 jobs take as long as 8.
  const parts = await Promise.all(batches.map(async (batch) => {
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
    return (r.results || []).filter((x) => ids.has(x.job_id));
  }));
  return parts.flat();
}

function inMarket(j: Pick<Job, "location" | "country" | "remote">, prefs: PrefsT) {
  const loc = j.location || "";
  return (prefs.markets.includes("CA") && j.country === "CA") ||
    (prefs.markets.includes("VN") && j.country === "VN") ||
    (prefs.markets.includes("APAC") && (["VN", "HK", "SG"].includes(j.country || "") || APAC.test(loc))) ||
    (prefs.markets.includes("REMOTE") && !!j.remote);
}

/** Fill in missing Moledao descriptions so the AI scores from the real JD, not just the title. */
async function withDescriptions(jobs: Job[]) {
  await Promise.all(jobs.map(async (j) => {
    if (j.description || !j.id.startsWith("mole:")) return;
    try { j.description = await moledaoDescription(j.id.slice(5)); } catch { /* title only */ }
  }));
  return jobs;
}

export type ScoredRow = Scored & { status?: string };

/**
 * Score the `limit` unscored jobs that look closest to the user's target roles.
 * Ranks by title fit first (instant), then asks the AI only about the best candidates.
 */
export async function scoreForUser(db: SupabaseClient, userId: string, cv: CVT, prefs: PrefsT, lang: "vi" | "en", limit = 16): Promise<Scored[]> {
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: jobs }, { data: done }] = await Promise.all([
    db.from("jobs").select("id,company,title,location,remote,category,country,posted_at").eq("active", true).gte("scraped_at", since).order("posted_at", { ascending: false, nullsFirst: false }).limit(3000),
    db.from("job_matches").select("job_id").eq("user_id", userId).or("score.gte.0,status.eq.hidden"),
  ]);
  const seen = new Set((done || []).map((d) => d.job_id));
  const profile = roleProfile(cv.targetRoles, prefs.keywords, cv.experience.map((e) => e.role));
  const legacy = roleWords(cv, prefs);
  const pool = (jobs || []).filter((j) => !seen.has(j.id) && prefs.tracks.includes(j.category as "web3")).map((j) => ({
    j, fit: profile.phrases.length ? titleFit(j.title, profile) : passesFilter(j as unknown as Job, prefs, legacy) ? 50 : 0, mk: inMarket(j as unknown as Job, prefs),
  })).filter((x) => x.fit > 0);
  pool.sort((a, b) => Number(b.mk) - Number(a.mk) || b.fit - a.fit);
  const pick = pool.slice(0, limit).map((x) => x.j.id);
  if (!pick.length) return [];
  const { data: full } = await db.from("jobs").select("id,company,title,location,remote,description,salary,category,country").in("id", pick);
  const todo = await withDescriptions((full || []) as Job[]);
  const scored = await scoreJobs(cv, prefs, todo, lang);
  if (scored.length) {
    const { error } = await db.from("job_matches").upsert(scored.map((s) => ({ user_id: userId, job_id: s.job_id, score: Math.round(s.score), verdict: s.verdict, reasons: s.reasons.slice(0, 3), gaps: s.gaps.slice(0, 3) })), { onConflict: "user_id,job_id" });
    if (error) throw new Error(`db: ${error.message}`);
  }
  return scored;
}

/** Score the exact jobs a user picked (max 8 per call), whatever the filters say. */
export async function scoreSpecific(db: SupabaseClient, userId: string, cv: CVT, prefs: PrefsT, lang: "vi" | "en", ids: string[]) {
  const { data: jobs } = await db.from("jobs").select("id,company,title,location,remote,description,salary,category,country").in("id", ids.slice(0, 8));
  if (!jobs?.length) return [];
  const scored = await scoreJobs(cv, prefs, await withDescriptions(jobs as Job[]), lang);
  if (scored.length) {
    const { error } = await db.from("job_matches").upsert(scored.map((s) => ({ user_id: userId, job_id: s.job_id, score: Math.round(s.score), verdict: s.verdict, reasons: s.reasons.slice(0, 3), gaps: s.gaps.slice(0, 3) })), { onConflict: "user_id,job_id" });
    if (error) throw new Error(`db: ${error.message}`);
  }
  return scored;
}
