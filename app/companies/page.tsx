import { requireUser } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n";
import { eligibility, type Elig } from "@/lib/eligibility";
import { fetchAll } from "@/lib/fetch-all";
import Companies, { type Co } from "./Companies";

export const dynamic = "force-dynamic";

/** Company directory built from the jobs we already scan: who is hiring, where, and how many open roles. */
export default async function CompaniesPage() {
  const { supabase } = await requireUser();
  const lang = getLang();
  const jobs = await fetchAll((a, b) => supabase.from("jobs").select("company,title,location,remote,country,category,url,posted_at").eq("active", true).order("id").range(a, b), 15000);
  const map = new Map<string, Co>();
  for (const j of jobs || []) {
    const key = j.company.trim().toLowerCase();
    if (!key || key === "unknown") continue;
    const e: Elig = eligibility(j);
    const c: Co = map.get(key) || { name: j.company.trim(), open: 0, remote: 0, web3: false, elig: [], latest: null, sample: [], url: j.url };
    c.open++;
    if (j.remote) c.remote++;
    if (j.category === "web3") c.web3 = true;
    if (!c.elig.includes(e)) c.elig.push(e);
    if (j.posted_at && (!c.latest || j.posted_at > c.latest)) c.latest = j.posted_at;
    if (c.sample.length < 3 && !c.sample.includes(j.title)) c.sample.push(j.title);
    map.set(key, c);
  }
  const list = [...map.values()].sort((a, b) => b.open - a.open);
  return <Companies lang={lang} list={list} />;
}
