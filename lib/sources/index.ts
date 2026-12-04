import { COMPANIES, MOLEDAO_KEYWORDS, ADZUNA_QUERIES, REMOTIVE_CATEGORIES } from "./companies";
import { greenhouse, lever, ashby } from "./ats";
import { moledao, adzunaCanada, remotive } from "./boards";
import type { JobRow } from "./types";

export type SourceResult = { name: string; ok: boolean; count: number; error?: string };

export async function scanAll(): Promise<{ jobs: JobRow[]; report: SourceResult[]; okSources: string[] }> {
  const tasks: { name: string; run: () => Promise<JobRow[]> }[] = [
    ...COMPANIES.map((c) => ({
      name: `${c.name} (${c.ats})`,
      run: () => (c.ats === "greenhouse" ? greenhouse(c.slug, c.name, c.track) : c.ats === "lever" ? lever(c.slug, c.name, c.track) : ashby(c.slug, c.name, c.track)),
    })),
    { name: "Moledao", run: () => moledao(MOLEDAO_KEYWORDS) },
    { name: "Adzuna Canada", run: () => adzunaCanada(ADZUNA_QUERIES) },
    { name: "Remotive", run: () => remotive(REMOTIVE_CATEGORIES) },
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
