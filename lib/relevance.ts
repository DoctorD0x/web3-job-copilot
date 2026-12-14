/** Cheap, instant fit ranking from job titles. Runs on the server and in the browser. */

const STOP = new Set(["and", "the", "for", "with", "của", "và", "các", "senior", "junior", "lead", "manager", "head", "intern", "staff", "principal", "associate", "executive", "specialist", "officer", "chuyên", "viên", "trưởng", "nhân"]);

/** Expand common role names so "BD" also finds "Business Development" and the like. */
const SYN: Record<string, string[]> = {
  "business development": ["bd", "bizdev", "partnership", "partnerships", "sales", "account", "commercial"],
  bd: ["business development", "bizdev", "partnership"],
  partnership: ["partnerships", "partner", "alliances", "business development"],
  "relationship manager": ["relationship", "account manager", "client", "private banking", "wealth"],
  marketing: ["growth", "brand", "campaign", "acquisition"],
  growth: ["marketing", "acquisition", "user growth"],
  community: ["social", "ambassador", "moderator"],
  kol: ["influencer", "creator", "affiliate"],
  sales: ["account executive", "business development", "commercial"],
  operations: ["ops", "operation"],
  product: ["product manager", "pm"],
  engineer: ["developer", "engineering", "software"],
  developer: ["engineer", "software"],
  "customer support": ["support", "customer success", "cs"],
  compliance: ["aml", "kyc", "risk"],
  finance: ["accounting", "treasury", "fp&a"],
};

export type RoleProfile = { phrases: string[]; words: string[] };

/** Build the user's search profile from target roles, keywords and recent job titles. */
export function roleProfile(targetRoles: string[], keywords: string[], recentRoles: string[]): RoleProfile {
  const base = [...targetRoles, ...keywords, ...recentRoles.slice(0, 2)]
    .flatMap((r) => r.toLowerCase().split(/[,/|;()]| or | hoặc /))
    .map((s) => s.trim()).filter((s) => s.length > 1);
  const phrases = new Set<string>();
  for (const b of base) {
    phrases.add(b);
    for (const [k, v] of Object.entries(SYN)) if (b.includes(k)) v.forEach((x) => phrases.add(x));
  }
  const words = new Set<string>();
  for (const p of phrases) for (const w of p.split(/\s+/)) if (w.length > 2 && !STOP.has(w)) words.add(w);
  return { phrases: [...phrases], words: [...words] };
}

const has = (t: string, w: string) => (w.length <= 3 ? new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i").test(t) : t.includes(w));

/** 0 to 100: how close a job title is to what the user wants. */
export function titleFit(title: string, p: RoleProfile): number {
  if (!p.phrases.length) return 0;
  const t = title.toLowerCase();
  let s = 0;
  for (const ph of p.phrases) if (ph.length > 2 && has(t, ph)) s = Math.max(s, ph.includes(" ") ? 70 : 55);
  const hits = p.words.filter((w) => has(t, w)).length;
  s += Math.min(30, hits * 12);
  return Math.min(100, s);
}
