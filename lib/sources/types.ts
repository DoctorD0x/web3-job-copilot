export type Track = "web3" | "traditional";
export type JobRow = {
  id: string; source: string; company: string; title: string; location: string | null; remote: boolean | null;
  url: string; description: string | null; salary: string | null; posted_at: string | null; category: Track; country: string | null;
};

const CA = /\b(canada|canadian|toronto|vancouver|montr[eé]al|calgary|ottawa|edmonton|waterloo|winnipeg|halifax|qu[eé]bec|victoria, bc|mississauga|ontario|british columbia|alberta)\b|,\s*(on|bc|qc|ab|mb|ns)\b/i;
const VN = /\b(vietnam|viet nam|ho chi minh|hanoi|ha noi|da nang)\b/i;
const HK = /\b(hong kong)\b/i;
const SG = /\bsingapore\b/i;

export function countryOf(loc: string | null | undefined): string | null {
  if (!loc) return null;
  if (CA.test(loc)) return "CA";
  if (VN.test(loc)) return "VN";
  if (HK.test(loc)) return "HK";
  if (SG.test(loc)) return "SG";
  return null;
}
export const isRemote = (s: string | null | undefined) => !!s && /remote|anywhere|worldwide|global/i.test(s);

export function htmlToText(h: string | null | undefined): string | null {
  if (!h) return null;
  const s = h
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/<(br|\/p|\/li|\/h\d)[^>]*>/gi, "\n").replace(/<li[^>]*>/gi, "- ").replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim();
  return s.slice(0, 12000);
}

export async function getJSON<T>(url: string, init?: RequestInit, ms = 15000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal, headers: { "user-agent": "Web3JobCopilot/1.0", accept: "application/json", ...(init?.headers || {}) }, cache: "no-store" });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return (await r.json()) as T;
  } finally { clearTimeout(timer); }
}
