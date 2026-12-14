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

// Adzuna: large job index for many countries (ca, us, gb, de, fr, nl, au, sg, in...). Needs free keys from developer.adzuna.com.
type AZ = { results: { id: string; title: string; description: string; redirect_url: string; created?: string; salary_min?: number; salary_max?: number;
  company?: { display_name?: string }; location?: { display_name?: string } }[] };
const AZ_COUNTRY: Record<string, { name: string; cur: string; code: string | null }> = {
  ca: { name: "Canada", cur: "CAD", code: "CA" }, us: { name: "United States", cur: "USD", code: "US" }, gb: { name: "United Kingdom", cur: "GBP", code: "EU" },
  de: { name: "Germany", cur: "EUR", code: "EU" }, fr: { name: "France", cur: "EUR", code: "EU" }, nl: { name: "Netherlands", cur: "EUR", code: "EU" },
  au: { name: "Australia", cur: "AUD", code: null }, sg: { name: "Singapore", cur: "SGD", code: "SG" },
};
export async function adzuna(country: string, queries: string[]): Promise<JobRow[]> {
  const id = process.env.ADZUNA_APP_ID, key = process.env.ADZUNA_APP_KEY;
  const meta = AZ_COUNTRY[country];
  if (!id || !key || !meta) return [];
  const out = new Map<string, JobRow>();
  for (const q of queries) {
    const u = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${id}&app_key=${key}&results_per_page=50&max_days_old=14&what=${encodeURIComponent(q)}&content-type=application/json`;
    const j = await getJSON<AZ>(u);
    for (const x of j.results || []) {
      const loc = x.location?.display_name ? `${x.location.display_name}, ${meta.name}` : meta.name;
      out.set(x.id, { id: `az:${x.id}`, source: `adzuna ${country}`, company: x.company?.display_name || "Unknown", title: x.title.replace(/<[^>]+>/g, ""),
        location: loc, remote: isRemote(x.title + " " + x.description), url: x.redirect_url, description: htmlToText(x.description),
        salary: x.salary_min ? `${meta.cur} ${Math.round(x.salary_min)} to ${Math.round(x.salary_max || x.salary_min)} /year` : null,
        posted_at: x.created || null, category: WEB3.test(x.title + " " + (x.company?.display_name || "")) ? "web3" : "traditional", country: meta.code });
    }
  }
  return [...out.values()];
}
/** Kept for older imports. */
export const adzunaCanada = (queries: string[]) => adzuna("ca", queries);

const WEB3 = /crypto|web3|blockchain|defi|token|nft|bitcoin|ethereum|solana|exchange \(cex\)/i;
const cat = (s: string): "web3" | "traditional" => (WEB3.test(s) ? "web3" : "traditional");

// Remotive: remote jobs; keep the ones open to Canada or worldwide.
type RM = { jobs: { id: number; url: string; title: string; company_name: string; candidate_required_location?: string; description?: string; publication_date?: string; salary?: string; tags?: string[] }[] };
export async function remotive(categories: string[]): Promise<JobRow[]> {
  const out: JobRow[] = [];
  for (const c of categories) {
    const j = await getJSON<RM>(`https://remotive.com/api/remote-jobs?category=${encodeURIComponent(c)}&limit=100`);
    for (const x of j.jobs || []) {
      const loc = x.candidate_required_location || "Worldwide";
      const web3 = WEB3.test(`${x.title} ${x.company_name} ${(x.tags || []).join(" ")}`);
      out.push({ id: `rm:${x.id}`, source: "remotive", company: x.company_name, title: x.title, location: `Remote, ${loc}`, remote: true, url: x.url,
        description: htmlToText(x.description), salary: x.salary || null, posted_at: x.publication_date ? new Date(x.publication_date).toISOString() : null,
        category: web3 ? "web3" : "traditional", country: countryOf(loc) });
    }
  }
  return out;
}


// Himalayas: large remote job board with location restrictions per job.
type HM = { jobs?: { title: string; companyName: string; applicationLink: string; guid: string; locationRestrictions?: string[]; pubDate?: number; description?: string;
  minSalary?: number; maxSalary?: number; currency?: string; categories?: string[] }[] };
export async function himalayas(pages = 5): Promise<JobRow[]> {
  const out: JobRow[] = [];
  for (let p = 0; p < pages; p++) {
    const j = await getJSON<HM>(`https://himalayas.app/jobs/api?limit=100&offset=${p * 100}`);
    if (!j.jobs?.length) break;
    for (const x of j.jobs) {
      const where = x.locationRestrictions?.length ? x.locationRestrictions.join(", ") : "Worldwide";
      out.push({ id: `hm:${x.guid}`.slice(0, 200), source: "himalayas", company: x.companyName, title: x.title, location: `Remote, ${where}`, remote: true,
        url: x.applicationLink || x.guid, description: htmlToText(x.description), salary: x.minSalary ? `${x.currency || "USD"} ${x.minSalary} to ${x.maxSalary || x.minSalary} /year` : null,
        posted_at: x.pubDate ? new Date(x.pubDate * 1000).toISOString() : null, category: cat(`${x.title} ${x.companyName} ${(x.categories || []).join(" ")}`), country: countryOf(where) });
    }
  }
  return out;
}

// Jobicy: remote jobs with a geo field.
type JC = { jobs?: { id: number; url: string; jobTitle: string; companyName: string; jobGeo?: string; jobDescription?: string; pubDate?: string; annualSalaryMin?: number; annualSalaryMax?: number; salaryCurrency?: string }[] };
export async function jobicy(): Promise<JobRow[]> {
  const j = await getJSON<JC>("https://jobicy.com/api/v2/remote-jobs?count=100");
  return (j.jobs || []).map((x) => {
    const where = x.jobGeo || "Anywhere";
    return { id: `jc:${x.id}`, source: "jobicy", company: x.companyName, title: x.jobTitle, location: `Remote, ${where}`, remote: true, url: x.url,
      description: htmlToText(x.jobDescription), salary: x.annualSalaryMin ? `${x.salaryCurrency || "USD"} ${x.annualSalaryMin} to ${x.annualSalaryMax || x.annualSalaryMin} /year` : null,
      posted_at: x.pubDate ? new Date(x.pubDate).toISOString() : null, category: cat(`${x.jobTitle} ${x.companyName}`), country: countryOf(where) };
  });
}

// Remote OK: remote jobs worldwide. Their terms ask for a link back, which the job URL provides.
type RO = { id?: string; url?: string; position?: string; company?: string; location?: string; description?: string; date?: string; salary_min?: number; salary_max?: number; tags?: string[] }[];
export async function remoteok(): Promise<JobRow[]> {
  const j = await getJSON<RO>("https://remoteok.com/api");
  return j.filter((x) => x.id && x.position).map((x) => {
    const where = x.location || "Worldwide";
    return { id: `ro:${x.id}`, source: "remoteok", company: x.company || "Unknown", title: x.position!, location: `Remote, ${where}`, remote: true, url: x.url || `https://remoteok.com/l/${x.id}`,
      description: htmlToText(x.description), salary: x.salary_min ? `USD ${x.salary_min} to ${x.salary_max || x.salary_min} /year` : null,
      posted_at: x.date || null, category: cat(`${x.position} ${x.company} ${(x.tags || []).join(" ")}`), country: countryOf(where) };
  });
}

// Arbeitnow: jobs in Europe (mostly Germany), many in English and remote.
type AN = { data?: { slug: string; company_name: string; title: string; description?: string; remote?: boolean; url: string; location?: string; created_at?: number }[] };
export async function arbeitnow(pages = 3): Promise<JobRow[]> {
  const out: JobRow[] = [];
  for (let p = 1; p <= pages; p++) {
    const j = await getJSON<AN>(`https://www.arbeitnow.com/api/job-board-api?page=${p}`);
    if (!j.data?.length) break;
    for (const x of j.data) {
      const loc = `${x.location || "Germany"}${/germany|deutschland/i.test(x.location || "") ? "" : ", Europe"}`;
      out.push({ id: `an:${x.slug}`.slice(0, 200), source: "arbeitnow", company: x.company_name, title: x.title, location: x.remote ? `Remote, ${loc}` : loc, remote: !!x.remote,
        url: x.url, description: htmlToText(x.description), salary: null, posted_at: x.created_at ? new Date(x.created_at * 1000).toISOString() : null,
        category: cat(`${x.title} ${x.company_name}`), country: "EU" });
    }
  }
  return out;
}
