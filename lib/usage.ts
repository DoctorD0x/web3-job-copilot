import type { SupabaseClient } from "@supabase/supabase-js";

/** Free plan limits per user. Set to 0 to disable a limit. Override with env vars. */
export const LIMITS = {
  application: { perMonth: Number(process.env.FREE_APPLICATIONS_PER_MONTH ?? 30) },
  score: { perMonth: Number(process.env.FREE_SCORES_PER_MONTH ?? 400) },
  chat: { perMonth: Number(process.env.FREE_CHAT_PER_MONTH ?? 300) },
  interview: { perMonth: Number(process.env.FREE_INTERVIEW_PER_MONTH ?? 60) },
} as const;
export type Kind = keyof typeof LIMITS;

/** Emails (comma separated in UNLIMITED_EMAILS) that skip limits, e.g. the owner. */
const unlimited = (email?: string | null) => !!email && (process.env.UNLIMITED_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).includes(email.toLowerCase());

const monthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString(); };

/** How many of this kind the user used this month. Missing table (setup.sql not re-run) counts as 0. */
export async function used(db: SupabaseClient, userId: string, kind: Kind): Promise<number> {
  const { count, error } = await db.from("usage_events").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", kind).gte("created_at", monthStart());
  return error ? 0 : count || 0;
}

/** Returns null when allowed (and records `n` uses), or an error body when over the limit. */
export async function take(db: SupabaseClient, user: { id: string; email?: string | null }, kind: Kind, n = 1): Promise<null | { error: "limit"; kind: Kind; limit: number; used: number }> {
  const limit = LIMITS[kind].perMonth;
  if (limit > 0 && !unlimited(user.email)) {
    const u = await used(db, user.id, kind);
    if (u + n > limit) return { error: "limit", kind, limit, used: u };
  }
  await db.from("usage_events").insert(Array.from({ length: n }, () => ({ user_id: user.id, kind })));
  return null;
}
