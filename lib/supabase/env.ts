// Accept a Supabase URL pasted with a path (e.g. ".../rest/v1/") and keep only the origin.
function origin(u: string | undefined): string {
  const s = (u || "").trim();
  try { return new URL(s).origin; } catch { return s.replace(/\/+$/, ""); }
}
export const SUPABASE_URL = origin(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
