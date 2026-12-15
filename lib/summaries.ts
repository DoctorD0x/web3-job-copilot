import type { SupabaseClient } from "@supabase/supabase-js";
import { structured, FAST_MODEL, langName } from "@/lib/ai";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Cached summaries for these jobs. Returns {} when the table is missing (setup.sql not re-run yet). */
export async function getSummaries(db: SupabaseClient, ids: string[], lang: "vi" | "en"): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const out: Record<string, string> = {};
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await db.from("job_summaries").select("job_id,summary").eq("lang", lang).in("job_id", ids.slice(i, i + 150));
    if (error) return out;
    for (const r of data || []) out[r.job_id] = r.summary;
  }
  return out;
}

/** Save summaries with the service role; failures are ignored (the cache is optional). */
export async function saveSummaries(rows: { job_id: string; summary: string }[], lang: "vi" | "en") {
  const clean = rows.filter((r) => r.summary?.trim());
  if (!clean.length) return;
  try { await supabaseAdmin().from("job_summaries").upsert(clean.map((r) => ({ ...r, lang })), { onConflict: "job_id,lang" }); } catch { /* optional */ }
}

/** Three short lines: what the job is, what it needs, who it fits. */
export async function summarize(job: { title: string; company: string; location: string | null; description: string | null }, lang: "vi" | "en"): Promise<string> {
  const r = await structured<{ summary: string }>({
    model: FAST_MODEL, maxTokens: 400, name: "job_summary",
    system: `Summarize a job post in ${langName(lang)} in at most 3 short sentences (under 70 words total): what the person will do, the must-have requirements (years, languages, location or work rights), and who it suits. Plain words, no hype, no em dashes. Never invent facts.`,
    prompt: `${job.title} at ${job.company} (${job.location || "location not stated"})\n\n${(job.description || "(no description)").slice(0, 6000)}`,
    schema: { type: "object", properties: { summary: { type: "string" } }, required: ["summary"] },
  });
  return r.summary.trim();
}
