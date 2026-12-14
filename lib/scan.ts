import type { SupabaseClient } from "@supabase/supabase-js";
import { scanAll, type SourceResult } from "@/lib/sources";

/** Fetch every source and save the jobs. No AI scoring here, so the board fills fast. */
export async function runScan(db: SupabaseClient): Promise<{ jobs: number; report: SourceResult[] }> {
  const { jobs, report } = await scanAll();
  const now = new Date().toISOString();
  for (let i = 0; i < jobs.length; i += 500) {
    const chunk = jobs.slice(i, i + 500).map((j) => ({ ...j, scraped_at: now, active: true }));
    const { error } = await db.from("jobs").upsert(chunk, { onConflict: "id" });
    if (error) report.push({ name: "db upsert", ok: false, count: 0, error: error.message });
  }
  // Jobs not seen for 10 days are treated as closed.
  await db.from("jobs").update({ active: false }).lt("scraped_at", new Date(Date.now() - 10 * 864e5).toISOString());
  return { jobs: jobs.length, report };
}

/** Time of the newest scan, or null if the table is empty. */
export async function lastScan(db: SupabaseClient): Promise<string | null> {
  const { data } = await db.from("jobs").select("scraped_at").order("scraped_at", { ascending: false }).limit(1).maybeSingle();
  return data?.scraped_at ?? null;
}
