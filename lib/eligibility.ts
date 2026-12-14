/** Where a job accepts applicants from, read from its location text. Used on the server and in the browser. */
export type Elig = "WW" | "CA" | "US" | "EU" | "APAC" | "VN" | "ONSITE";
type J = { location: string | null; remote: boolean | null; country: string | null };

const US = /\b(united states|usa|u\.s\.|us only|us-based|north america|americas)\b|\bUS\b/i;
const CA = /\b(canada|canadian|toronto|vancouver|montr[eé]al|calgary|ottawa)\b/i;
const EU = /\b(europe|european|emea|eu\b|uk\b|united kingdom|germany|france|spain|netherlands|poland|ireland|portugal|sweden|italy|cet|gmt)\b/i;
const APAC = /\b(apac|asia|asean|singapore|hong kong|malaysia|thailand|philippines|indonesia|taiwan|japan|korea|australia|india|dubai|uae)\b/i;
const VN = /\b(vietnam|viet nam|ho chi minh|hanoi|ha noi|hà nội|da nang)\b/i;
const WW = /\b(worldwide|anywhere|global|remote\s*-?\s*all|international|any location)\b/i;

export function eligibility(j: J): Elig {
  const loc = j.location || "";
  if (j.remote) {
    if (WW.test(loc) || /^\s*remote\s*$/i.test(loc) || !loc.trim()) return "WW";
    if (VN.test(loc)) return "VN";
    if (CA.test(loc) || j.country === "CA") return "CA";
    if (US.test(loc)) return "US";
    if (EU.test(loc)) return "EU";
    if (APAC.test(loc)) return "APAC";
    return "WW";
  }
  if (j.country === "VN" || VN.test(loc)) return "VN";
  if (j.country === "CA" || CA.test(loc)) return "CA";
  if (j.country === "US" || US.test(loc)) return "US";
  if (j.country === "EU" || EU.test(loc)) return "EU";
  if (j.country === "HK" || j.country === "SG" || APAC.test(loc)) return "APAC";
  return "ONSITE";
}

export const ELIG_LABEL: Record<"vi" | "en", Record<Elig, string>> = {
  vi: { WW: "Apply từ mọi nơi", CA: "Ở Canada", US: "Chỉ người ở Mỹ", EU: "Ở châu Âu", APAC: "Ở châu Á", VN: "Ở Việt Nam", ONSITE: "Làm tại chỗ" },
  en: { WW: "Apply from anywhere", CA: "In Canada", US: "US residents only", EU: "In Europe", APAC: "In Asia Pacific", VN: "In Vietnam", ONSITE: "On-site" },
};

/** Is this job open to someone who picked these markets? Worldwide remote is open to everyone. */
export function openTo(e: Elig, markets: string[]): boolean {
  if (e === "WW") return true;
  if (e === "ONSITE") return false;
  return markets.includes(e);
}
