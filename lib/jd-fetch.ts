import { structured, FAST_MODEL } from "@/lib/ai";
import { htmlToText, getJSON } from "@/lib/sources/types";
import { moledaoDescription } from "@/lib/sources/boards";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function getText(url: string, ms = 15000): Promise<string> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: "follow", cache: "no-store", headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8", "accept-language": "en,vi;q=0.8" } });
    if (!r.ok) throw new Error(`http_${r.status}`);
    return await r.text();
  } finally { clearTimeout(t); }
}

/** Pull schema.org JobPosting data, which most career sites embed for Google Jobs. */
function jobPostingLd(html: string): { company?: string; title?: string; text?: string } | null {
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  for (const b of blocks) {
    try {
      const data = JSON.parse(b.trim());
      const items: unknown[] = Array.isArray(data) ? data : data["@graph"] ? data["@graph"] : [data];
      for (const it of items as Record<string, unknown>[]) {
        if (!it || String(it["@type"]).toLowerCase() !== "jobposting") continue;
        const org = it.hiringOrganization as { name?: string } | undefined;
        const loc = JSON.stringify(it.jobLocation || it.applicantLocationRequirements || "").replace(/[{}"[\]]/g, " ").replace(/\s+/g, " ").slice(0, 300);
        return { company: org?.name, title: String(it.title || ""), text: `${htmlToText(String(it.description || "")) || ""}\n\nLocation: ${loc}${it.employmentType ? `\nType: ${it.employmentType}` : ""}` };
      }
    } catch { /* not JSON we understand */ }
  }
  return null;
}

/** Visible page text without scripts, styles and navigation. */
function pageText(html: string): string {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<(nav|footer|header|svg)[\s\S]*?<\/\1>/gi, " ");
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
  const og = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)/i)?.[1] || "";
  return `${title.trim()}\n${og}\n\n${(htmlToText(body) || "").replace(/[ \t]+/g, " ")}`.slice(0, 40000);
}

/** Fast paths for job sites with public APIs; otherwise the raw page. */
async function rawFromUrl(u: URL): Promise<{ text: string; company?: string; title?: string }> {
  const host = u.hostname.replace(/^www\./, "");
  const path = u.pathname;

  const li = path.match(/\/jobs\/view\/(?:[^/]*-)?(\d{6,})/)?.[1] || u.searchParams.get("currentJobId");
  if (host.endsWith("linkedin.com") && li) {
    const html = await getText(`https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${li}`);
    const title = html.match(/<h2[^>]*top-card-layout__title[^>]*>([\s\S]*?)<\/h2>/i)?.[1];
    const company = html.match(/topcard__org-name-link[^>]*>([\s\S]*?)<\/a>/i)?.[1];
    return { text: pageText(html), title: title && htmlToText(title) || undefined, company: company && htmlToText(company) || undefined };
  }
  const gh = host.match(/greenhouse\.io$/) && path.match(/^\/([^/]+)\/jobs\/(\d+)/);
  if (gh) {
    const j = await getJSON<{ title: string; content: string; location?: { name?: string }; company_name?: string }>(`https://boards-api.greenhouse.io/v1/boards/${gh[1]}/jobs/${gh[2]}`);
    return { title: j.title, company: j.company_name || gh[1], text: `${j.title}\nLocation: ${j.location?.name || "?"}\n\n${htmlToText(j.content) || ""}` };
  }
  const lv = host === "jobs.lever.co" && path.match(/^\/([^/]+)\/([0-9a-f-]{20,})/);
  if (lv) {
    const j = await getJSON<{ text: string; descriptionPlain?: string; lists?: { text: string; content: string }[]; additionalPlain?: string; categories?: { location?: string } }>(`https://api.lever.co/v0/postings/${lv[1]}/${lv[2]}`);
    const lists = (j.lists || []).map((l) => `${l.text}\n${htmlToText(l.content)}`).join("\n\n");
    return { title: j.text, company: lv[1], text: `${j.text}\nLocation: ${j.categories?.location || "?"}\n\n${j.descriptionPlain || ""}\n\n${lists}\n\n${j.additionalPlain || ""}` };
  }
  const mole = host.endsWith("moledao.io") && (path.match(/([A-Za-z0-9]{6,})\/?$/)?.[1] || u.searchParams.get("shortCode"));
  if (mole) {
    const d = await moledaoDescription(mole).catch(() => null);
    if (d) return { text: d };
  }
  const html = await getText(u.toString());
  const ld = jobPostingLd(html);
  if (ld?.text && ld.text.length > 200) return { text: `${ld.title || ""}\n${ld.text}`, title: ld.title, company: ld.company };
  return { text: pageText(html) };
}

export type JdFromLink = { company: string; title: string; jd: string; url: string };

/** Read a job link and return a clean JD. Throws "link_unreadable" when the page has no usable job text. */
export async function jdFromLink(link: string): Promise<JdFromLink> {
  let u: URL;
  try { u = new URL(link.trim()); } catch { throw new Error("bad_link"); }
  if (!/^https?:$/.test(u.protocol)) throw new Error("bad_link");
  let raw: Awaited<ReturnType<typeof rawFromUrl>>;
  try { raw = await rawFromUrl(u); } catch (e) { throw new Error(`link_unreadable:${e instanceof Error ? e.message : ""}`); }
  if (raw.text.replace(/\s+/g, " ").length < 250) throw new Error("link_unreadable:empty");

  const out = await structured<{ is_job: boolean; company: string; title: string; jd: string }>({
    model: FAST_MODEL,
    maxTokens: 6000,
    name: "job_post",
    system: `You extract one job posting from web page text. Keep the full job description: about the role, responsibilities, requirements, nice-to-haves, location, salary, benefits, how to apply. Drop menus, cookie notices, other job listings and footer text. Copy wording; do not summarize or invent. If the page is not a single job posting (login wall, search results, error page), set is_job to false.`,
    prompt: `URL: ${u.toString()}\n${raw.company ? `Company hint: ${raw.company}\n` : ""}${raw.title ? `Title hint: ${raw.title}\n` : ""}\nPAGE TEXT\n${raw.text.slice(0, 30000)}`,
    schema: { type: "object", properties: { is_job: { type: "boolean" }, company: { type: "string" }, title: { type: "string" }, jd: { type: "string" } }, required: ["is_job", "company", "title", "jd"] },
  });
  if (!out.is_job || out.jd.length < 150) throw new Error("link_unreadable:not_job");
  return { company: out.company || raw.company || u.hostname, title: out.title || raw.title || "Job", jd: `${out.jd}\n\nURL: ${u.toString()}`, url: u.toString() };
}
