import { z } from "zod";

export const Prefs = z.object({
  tracks: z.array(z.enum(["web3", "traditional"])).default(["web3", "traditional"]),
  markets: z.array(z.enum(["CA", "US", "EU", "VN", "APAC", "REMOTE"])).default(["CA", "REMOTE"]),
  workAuthCA: z.enum(["citizen_pr", "open_permit", "needs_sponsorship", "unknown"]).default("unknown"),
  keywords: z.array(z.string()).default([]),
  /** Daily email with new good matches. */
  alerts: z.boolean().default(true),
  alertedAt: z.string().optional(),
  onboarded: z.boolean().optional(),
});
export type PrefsT = z.infer<typeof Prefs>;
export const parsePrefs = (v: unknown): PrefsT => { const r = Prefs.safeParse(v ?? {}); return r.success ? r.data : Prefs.parse({}); };

export const WORK_AUTH_TEXT: Record<PrefsT["workAuthCA"], string> = {
  citizen_pr: "Canadian citizen or permanent resident: can work in Canada without sponsorship.",
  open_permit: "Holds an open work permit for Canada.",
  needs_sponsorship: "Not yet authorized to work in Canada: would need a work permit or employer sponsorship (LMIA). Remote roles open to non-residents are fine.",
  unknown: "Canadian work authorization not stated.",
};
