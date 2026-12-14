import { JobRow, Track, countryOf, isRemote, htmlToText, getJSON } from "./types";

type GH = { jobs: { id: number; title: string; location?: { name?: string }; absolute_url: string; updated_at?: string; content?: string }[] };
export async function greenhouse(board: string, company: string, category: Track): Promise<JobRow[]> {
  const j = await getJSON<GH>(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`);
  return j.jobs.map((x) => {
    const loc = x.location?.name || null;
    return { id: `gh:${board}:${x.id}`, source: "greenhouse", company, title: x.title, location: loc, remote: isRemote(loc), url: x.absolute_url,
      description: htmlToText(x.content), salary: null, posted_at: x.updated_at || null, category, country: countryOf(loc) };
  });
}

type LV = { id: string; text: string; hostedUrl: string; createdAt?: number; descriptionPlain?: string; additionalPlain?: string; workplaceType?: string;
  categories?: { location?: string; allLocations?: string[] }; lists?: { text: string; content: string }[]; salaryRange?: { min?: number; max?: number; currency?: string } };
export async function lever(site: string, company: string, category: Track): Promise<JobRow[]> {
  const j = await getJSON<LV[]>(`https://api.lever.co/v0/postings/${site}?mode=json`);
  return j.map((x) => {
    const loc = x.categories?.allLocations?.join(", ") || x.categories?.location || null;
    const lists = (x.lists || []).map((l) => `${l.text}\n${htmlToText(l.content) || ""}`).join("\n\n");
    const sal = x.salaryRange?.min ? `${x.salaryRange.min} to ${x.salaryRange.max} ${x.salaryRange.currency || ""}`.trim() : null;
    return { id: `lv:${site}:${x.id}`, source: "lever", company, title: x.text, location: loc, remote: x.workplaceType === "remote" || isRemote(loc),
      url: x.hostedUrl, description: [x.descriptionPlain, lists, x.additionalPlain].filter(Boolean).join("\n\n").slice(0, 12000) || null,
      salary: sal, posted_at: x.createdAt ? new Date(x.createdAt).toISOString() : null, category, country: countryOf(loc) };
  });
}

type AB = { jobs: { id: string; title: string; location?: string; secondaryLocations?: { location: string }[]; isRemote?: boolean; jobUrl: string;
  publishedAt?: string; descriptionPlain?: string; compensation?: { compensationTierSummary?: string } }[] };
export async function ashby(org: string, company: string, category: Track): Promise<JobRow[]> {
  const j = await getJSON<AB>(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(org)}?includeCompensation=true`);
  return j.jobs.map((x) => {
    const loc = [x.location, ...(x.secondaryLocations || []).map((s) => s.location)].filter(Boolean).join(", ") || null;
    return { id: `ab:${org}:${x.id}`, source: "ashby", company, title: x.title, location: loc, remote: !!x.isRemote || isRemote(loc), url: x.jobUrl,
      description: x.descriptionPlain?.slice(0, 12000) || null, salary: x.compensation?.compensationTierSummary || null,
      posted_at: x.publishedAt || null, category, country: countryOf(loc) };
  });
}

// Workable public widget API (no description in the list; the job page is read on demand).
type WK = { results?: { shortcode: string; title: string; remote?: boolean; published?: string; location?: { city?: string; region?: string; country?: string } }[] };
export async function workable(slug: string, company: string, category: Track): Promise<JobRow[]> {
  const j = await getJSON<WK>(`https://apply.workable.com/api/v3/accounts/${slug}/jobs`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "", location: [], department: [], worktype: [], remote: [] }),
  });
  return (j.results || []).map((x) => {
    const loc = [x.location?.city, x.location?.region, x.location?.country].filter(Boolean).join(", ") || null;
    return { id: `wk:${slug}:${x.shortcode}`, source: "workable", company, title: x.title, location: x.remote ? `Remote${loc ? `, ${loc}` : ""}` : loc, remote: !!x.remote || isRemote(loc),
      url: `https://apply.workable.com/${slug}/j/${x.shortcode}/`, description: null, salary: null, posted_at: x.published || null, category, country: countryOf(loc) };
  });
}

type BZ = { id: string; name: string; url: string; published_date?: string; location?: { name?: string; is_remote?: boolean; country?: { name?: string } }; salary?: string }[];
export async function breezy(slug: string, company: string, category: Track): Promise<JobRow[]> {
  const j = await getJSON<BZ>(`https://${slug}.breezy.hr/json`);
  return j.map((x) => {
    const loc = x.location?.name || x.location?.country?.name || null;
    return { id: `bz:${slug}:${x.id}`, source: "breezy", company, title: x.name, location: x.location?.is_remote ? `Remote${loc ? `, ${loc}` : ""}` : loc, remote: !!x.location?.is_remote || isRemote(loc),
      url: x.url, description: null, salary: x.salary || null, posted_at: x.published_date || null, category, country: countryOf(loc) };
  });
}

type SR = { content?: { id: string; name: string; releasedDate?: string; location?: { city?: string; country?: string; remote?: boolean; fullLocation?: string } }[] };
export async function smartrecruiters(id: string, company: string, category: Track): Promise<JobRow[]> {
  const j = await getJSON<SR>(`https://api.smartrecruiters.com/v1/companies/${id}/postings?limit=100`);
  return (j.content || []).map((x) => {
    const loc = x.location?.fullLocation || [x.location?.city, x.location?.country].filter(Boolean).join(", ") || null;
    return { id: `sr:${id}:${x.id}`, source: "smartrecruiters", company, title: x.name, location: x.location?.remote ? `Remote, ${loc || ""}`.replace(/, $/, "") : loc,
      remote: !!x.location?.remote || isRemote(loc), url: `https://jobs.smartrecruiters.com/${id}/${x.id}`, description: null, salary: null,
      posted_at: x.releasedDate || null, category, country: countryOf(loc) };
  });
}

type RC = { offers?: { id: number; title: string; location?: string; remote?: boolean; careers_url: string; description?: string; requirements?: string; published_at?: string; country?: string; city?: string }[] };
export async function recruitee(slug: string, company: string, category: Track): Promise<JobRow[]> {
  const j = await getJSON<RC>(`https://${slug}.recruitee.com/api/offers/`);
  return (j.offers || []).map((x) => {
    const loc = x.location || [x.city, x.country].filter(Boolean).join(", ") || null;
    return { id: `rc:${slug}:${x.id}`, source: "recruitee", company, title: x.title, location: loc, remote: !!x.remote || isRemote(loc), url: x.careers_url,
      description: htmlToText(`${x.description || ""}\n${x.requirements || ""}`), salary: null, posted_at: x.published_at || null, category, country: countryOf(loc) };
  });
}
