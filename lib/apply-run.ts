import type { SupabaseClient } from "@supabase/supabase-js";
import { parseCV } from "@/lib/cv";
import { parsePrefs } from "@/lib/prefs";
import { tailor } from "@/lib/generate";
import { moledaoDescription } from "@/lib/sources/boards";
import { jdFromLink } from "@/lib/jd-fetch";
import { structured, FAST_MODEL } from "@/lib/ai";

export type ApplySource = { job_id: string } | { link: string; company?: string; title?: string } | { jd: string; company?: string; title?: string };

/** Turn the request into company, title and JD text. Throws "job_not_found", "bad_link" or "link_unreadable:...". */
export async function resolveJob(db: SupabaseClient, src: ApplySource): Promise<{ company: string; title: string; jd: string; job_id: string | null }> {
  if ("job_id" in src) {
    const { data: j } = await db.from("jobs").select("id,company,title,location,description,url,salary").eq("id", src.job_id).maybeSingle();
    if (!j) throw new Error("job_not_found");
    let desc = j.description as string | null;
    if (!desc && j.id.startsWith("mole:")) desc = await moledaoDescription(j.id.slice(5)).catch(() => null);
    if (!desc && j.url) desc = await jdFromLink(j.url).then((x) => x.jd).catch(() => null);
    return { job_id: j.id, company: j.company, title: j.title, jd: `${j.title}\nLocation: ${j.location || "?"}${j.salary ? `\nSalary: ${j.salary}` : ""}\nURL: ${j.url}\n\n${desc || "(No description available. Work from the title and company.)"}` };
  }
  if ("link" in src) {
    const x = await jdFromLink(src.link);
    return { job_id: null, company: src.company?.trim() || x.company, title: src.title?.trim() || x.title, jd: x.jd };
  }
  let { company, title } = src;
  if (!company?.trim() || !title?.trim()) {
    const x = await structured<{ company: string; title: string }>({
      model: FAST_MODEL, maxTokens: 200, name: "job_names",
      system: "Return the hiring company and the job title from this job description. Use \"Unknown\" if missing.",
      prompt: src.jd.slice(0, 6000),
      schema: { type: "object", properties: { company: { type: "string" }, title: { type: "string" } }, required: ["company", "title"] },
    }).catch(() => ({ company: "Unknown", title: "Job" }));
    company = company?.trim() || x.company; title = title?.trim() || x.title;
  }
  return { job_id: null, company: company!, title: title!, jd: src.jd };
}

/**
 * Write the tailored CV, analysis and letter for an application row that is already saved with status "generating".
 * Runs after the response is sent (waitUntil). Uses the service-role client, always filtered by user id.
 */
export async function runApplication(db: SupabaseClient, userId: string, appId: string, src: ApplySource) {
  try {
    const { data: p } = await db.from("profiles").select("cv,preferences,lang").eq("id", userId).single();
    const job = await resolveJob(db, src);
    await db.from("applications").update({ company: job.company, title: job.title, jd: job.jd, job_id: job.job_id }).eq("id", appId).eq("user_id", userId);
    const out = await tailor(parseCV(p?.cv), parsePrefs(p?.preferences), job, p?.lang === "en" ? "en" : "vi");
    await db.from("applications").update({ analysis: out.analysis, cv: out.cv, cover_letter: out.cover_letter, status: "draft" }).eq("id", appId).eq("user_id", userId);
    if (job.job_id) await db.from("job_matches").update({ status: "saved" }).eq("user_id", userId).eq("job_id", job.job_id).eq("status", "new");
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    const code = m.startsWith("link_unreadable") ? "link_unreadable" : m.startsWith("bad_link") ? "bad_link" : m.startsWith("job_not_found") ? "job_not_found" : "failed";
    console.error("apply run", appId, m);
    await db.from("applications").update({ status: "failed", analysis: { _source: src, _error: code, _detail: m.slice(0, 300) } }).eq("id", appId).eq("user_id", userId);
  }
}
