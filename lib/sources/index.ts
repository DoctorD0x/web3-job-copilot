import { COMPANIES, MOLEDAO_KEYWORDS, ADZUNA_QUERIES, REMOTIVE_CATEGORIES, ADZUNA_COUNTRIES, type Company } from "./companies";
import { greenhouse, lever, ashby, workable, breezy, smartrecruiters, recruitee } from "./ats";
import { moledao, adzuna, remotive, himalayas, jobicy, remoteok, arbeitnow } from "./boards";
import type { JobRow } from "./types";

function byAts(c: Company) {
  switch (c.ats) {
    case "greenhouse": return greenhouse(c.slug, c.name, c.track);
    case "lever": return lever(c.slug, c.name, c.track);
    case "ashby": return ashby(c.slug, c.name, c.track);
    case "workable": return workable(c.slug, c.name, c.track);
    case "breezy": return breezy(c.slug, c.name, c.track);
    case "smartrecruiters": return smartrecruiters(c.slug, c.name, c.track);
    case "recruitee": return recruitee(c.slug, c.name, c.track);
  }
}

export type SourceResult = { name: string; ok: boolean; count: number; error?: string };

export async function scanAll(): Promise<{ jobs: JobRow[]; report: SourceResult[]; okSources: string[] }> {
  const tasks: { name: string; run: () => Promise<JobRow[]> }[] = [
    ...COMPANIES.map((c) => ({ name: `${c.name} (${c.ats})`, run: () => byAts(c) })),
    { name: "Moledao", run: () => moledao(MOLEDAO_KEYWORDS) },
    ...ADZUNA_COUNTRIES.map((cc) => ({ name: `Adzuna ${cc}`, run: () => adzuna(cc, ADZUNA_QUERIES) })),
    { name: "Remotive", run: () => remotive(REMOTIVE_CATEGORIES) },
    { name: "Himalayas", run: () => himalayas(5) },
    { name: "Jobicy", run: () => jobicy() },
    { name: "Remote OK", run: () => remoteok() },
    { name: "Arbeitnow", run: () => arbeitnow(3) },
  ];
  const settled = await Promise.allSettled(tasks.map((t) => t.run()));
  const jobs = new Map<string, JobRow>();
  const report: SourceResult[] = [];
  settled.forEach((s, i) => {
    if (s.status === "fulfilled") { s.value.forEach((j) => jobs.set(j.id, j)); report.push({ name: tasks[i].name, ok: true, count: s.value.length }); }
    else report.push({ name: tasks[i].name, ok: false, count: 0, error: String(s.reason?.message || s.reason).slice(0, 160) });
  });
  return { jobs: [...jobs.values()], report, okSources: report.filter((r) => r.ok).map((r) => r.name) };
}
