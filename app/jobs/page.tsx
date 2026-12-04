import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import { parsePrefs } from "@/lib/prefs";
import JobsClient, { type Match } from "./JobsClient";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const [{ data: p }, { data: rows }] = await Promise.all([
    supabase.from("profiles").select("preferences").eq("id", user.id).single(),
    supabase.from("job_matches").select("job_id,score,verdict,reasons,gaps,status,created_at,jobs(company,title,location,remote,url,salary,source,category,country,posted_at)")
      .eq("user_id", user.id).order("score", { ascending: false }).limit(400),
  ]);
  return <JobsClient lang={lang} d={dictFor(lang)} prefs={parsePrefs(p?.preferences)} initial={(rows || []) as unknown as Match[]} />;
}
