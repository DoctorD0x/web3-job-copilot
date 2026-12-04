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
