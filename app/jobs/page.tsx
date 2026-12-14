import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import { parsePrefs } from "@/lib/prefs";
import { parseCV, completeness } from "@/lib/cv";
import JobsClient, { type JobT, type MatchT } from "./JobsClient";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const [{ data: p }, { data: jobs }, { data: matches }] = await Promise.all([
    supabase.from("profiles").select("preferences,cv").eq("id", user.id).maybeSingle(),
    supabase.from("jobs").select("id,company,title,location,remote,url,salary,source,category,country,posted_at,scraped_at")
      .eq("active", true).order("posted_at", { ascending: false, nullsFirst: false }).limit(1500),
    supabase.from("job_matches").select("job_id,score,verdict,reasons,gaps,status").eq("user_id", user.id),
  ]);
  const last = (jobs || []).reduce<string | null>((m, j) => (!m || j.scraped_at > m ? j.scraped_at : m), null);
  return (
    <JobsClient
      lang={lang}
      d={dictFor(lang)}
      prefs={parsePrefs(p?.preferences)}
      cvPct={completeness(parseCV(p?.cv))}
      jobs={(jobs || []) as JobT[]}
      matches={(matches || []) as MatchT[]}
      lastScan={last}
    />
  );
}
