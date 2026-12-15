import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import { parsePrefs } from "@/lib/prefs";
import { parseCV, completeness } from "@/lib/cv";
import { roleProfile } from "@/lib/relevance";
import { getSummaries } from "@/lib/summaries";
import { fetchAll } from "@/lib/fetch-all";
import JobsClient, { type JobT, type MatchT } from "./JobsClient";

export const dynamic = "force-dynamic";

export default async function JobsPage({ searchParams }: { searchParams: { q?: string } }) {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const [{ data: p }, jobs, matches] = await Promise.all([
    supabase.from("profiles").select("preferences,cv").eq("id", user.id).maybeSingle(),
    fetchAll((a, b) => supabase.from("jobs").select("id,company,title,location,remote,url,salary,source,category,country,posted_at,scraped_at")
      .eq("active", true).order("posted_at", { ascending: false, nullsFirst: false }).order("id").range(a, b), 12000),
    fetchAll((a, b) => supabase.from("job_matches").select("job_id,score,verdict,reasons,gaps,status").eq("user_id", user.id).order("job_id").range(a, b), 5000),
  ]);
  const cv = parseCV(p?.cv);
  const prefs = parsePrefs(p?.preferences);
  // Same job posted on two boards: keep the first (newest) copy.
  const seen = new Set<string>();
  const unique = (jobs || []).filter((j) => { const k = `${j.company}|${j.title}`.toLowerCase().replace(/\s+/g, " "); if (seen.has(k)) return false; seen.add(k); return true; });
  const last = unique.reduce<string | null>((m, j) => (!m || j.scraped_at > m ? j.scraped_at : m), null);
  const summaries = await getSummaries(supabase, unique.slice(0, 600).map((j) => j.id), lang);
  const chips = [...new Set([...cv.targetRoles, ...prefs.keywords].map((s) => s.trim()).filter(Boolean))].slice(0, 8);
  return (
    <JobsClient
      lang={lang}
      d={dictFor(lang)}
      prefs={prefs}
      cvPct={completeness(cv)}
      jobs={unique as JobT[]}
      matches={(matches || []) as MatchT[]}
      lastScan={last}
      profile={roleProfile(cv.targetRoles, prefs.keywords, cv.experience.map((e) => e.role))}
      chips={chips}
      summaries={summaries}
      initialQ={searchParams.q || ""}
    />
  );
}
