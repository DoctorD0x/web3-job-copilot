import { JobRow, countryOf, isRemote, htmlToText, getJSON } from "./types";

// Moledao: Web3 board used by Asian exchanges (KCEX, MEXC, Gate, Bitget, BingX...).
type MoleItem = { id: string; name: string; shortCode: string; publicTitleSlug?: string; sourceName?: string; type?: number; publishedAt?: string;
  salaryFrom?: number; salaryTo?: number; symbol?: string; salaryPeriod?: number; showSalary?: number;
  location?: { full?: string; remoteRegion?: string }; belonging?: { name?: string; handle?: string } };
export async function moledao(keywords: string[], pages = 2, latestPages = 10): Promise<JobRow[]> {
  const seen = new Map<string, JobRow>();
  // "" = the newest jobs of every kind (like the Moledao board itself), then keyword searches.
  for (const kw of ["", ...keywords]) {
    const max = kw ? pages : latestPages;
    for (let p = 1; p <= max; p++) {
      const q = kw ? `&name=${encodeURIComponent(kw)}` : "";
      let j: { data: { list: MoleItem[] } };
      try { j = await getJSON<{ data: { list: MoleItem[] } }>(`https://api.moledao.io/api/career/list?pageNum=${p}&pageSize=50${q}`); }
      catch (e) { if (seen.size) break; throw e; }
      const list = j.data?.list || [];
      for (const x of list) {
        const loc = x.location?.full || x.location?.remoteRegion || null;
        const remote = x.type === 3 || isRemote(loc);
        const per = x.salaryPeriod === 4 ? "/month" : x.salaryPeriod === 5 ? "/year" : "";
        seen.set(x.shortCode, {
          id: `mole:${x.shortCode}`, source: "moledao", company: x.belonging?.name || x.sourceName || "Unknown", title: x.name,
          location: remote && loc ? `Remote, ${loc}` : loc || (remote ? "Remote" : null), remote,
          url: `https://moledao.io/jobs/${x.belonging?.handle || "company"}/${x.publicTitleSlug || "job"}/${x.shortCode}`,
          description: null, salary: x.showSalary && x.salaryFrom ? `${x.salaryFrom} to ${x.salaryTo} ${x.symbol || "USD"}${per}` : null,
          posted_at: x.publishedAt || null, category: "web3", country: countryOf(loc),
        });
      }
      if (list.length < 50) break;
    }
  }
  return [...seen.values()];
}

/** Fetch the description for a Moledao job (list results have none). */
export async function moledaoDescription(shortCode: string): Promise<string | null> {
  const j = await getJSON<{ data?: { content?: { content?: string } } }>(`https://api.moledao.io/api/career/details?shortCode=${shortCode}`);
  return htmlToText(j.data?.content?.content);
}

// Adzuna Canada: large traditional job index. Needs free keys from developer.adzuna.com.
type AZ = { results: { id: string; title: string; description: string; redirect_url: string; created?: string; salary_min?: number; salary_max?: number;
  company?: { display_name?: string }; location?: { display_name?: string } }[] };
export async function adzunaCanada(queries: string[]): Promise<JobRow[]> {
  const id = process.env.ADZUNA_APP_ID, key = process.env.ADZUNA_APP_KEY;
  if (!id || !key) return [];
  const out = new Map<string, JobRow>();
  for (const q of queries) {
    const u = `https://api.adzuna.com/v1/api/jobs/ca/search/1?app_id=${id}&app_key=${key}&results_per_page=50&max_days_old=14&what=${encodeURIComponent(q)}&content-type=application/json`;
    const j = await getJSON<AZ>(u);
    for (const x of j.results || []) {
      const loc = x.location?.display_name ? `${x.location.display_name}, Canada` : "Canada";
      out.set(x.id, { id: `az:${x.id}`, source: "adzuna", company: x.company?.display_name || "Unknown", title: x.title.replace(/<[^>]+>/g, ""),
        location: loc, remote: isRemote(x.title + " " + x.description), url: x.redirect_url, description: htmlToText(x.description),
        salary: x.salary_min ? `CAD ${Math.round(x.salary_min)} to ${Math.round(x.salary_max || x.salary_min)} /year` : null,
        posted_at: x.created || null, category: "traditional", country: "CA" });
    }
  }
  return [...out.values()];
}

// Remotive: remote jobs; keep the ones open to Canada or worldwide.
type RM = { jobs: { id: number; url: string; title: string; company_name: string; candidate_required_location?: string; description?: string; publication_date?: string; salary?: string; tags?: string[] }[] };
export async function remotive(categories: string[]): Promise<JobRow[]> {
  const out: JobRow[] = [];
  for (const c of categories) {
    const j = await getJSON<RM>(`https://remotive.com/api/remote-jobs?category=${encodeURIComponent(c)}&limit=100`);
    for (const x of j.jobs || []) {
      const loc = x.candidate_required_location || "Worldwide";
      if (!/canada|worldwide|anywhere|americas|north america/i.test(loc)) continue;
      const web3 = /crypto|web3|blockchain|defi|token|nft/i.test(`${x.title} ${x.company_name} ${(x.tags || []).join(" ")}`);
      out.push({ id: `rm:${x.id}`, source: "remotive", company: x.company_name, title: x.title, location: `Remote, ${loc}`, remote: true, url: x.url,
        description: htmlToText(x.description), salary: x.salary || null, posted_at: x.publication_date ? new Date(x.publication_date).toISOString() : null,
        category: web3 ? "web3" : "traditional", country: /canada/i.test(loc) ? "CA" : null });
    }
  }
  return out;
}
