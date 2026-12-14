import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { parseCV, completeness } from "@/lib/cv";
import { parsePrefs } from "@/lib/prefs";
import { scoreForUser, scoreSpecific } from "@/lib/match";
import { route } from "@/lib/http";
import { take } from "@/lib/usage";

export const maxDuration = 300;

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const body = await req.json().catch(() => ({}));
  const { data: p } = await supabase.from("profiles").select("cv,preferences,lang").eq("id", user.id).maybeSingle();
  const cv = parseCV(p?.cv);
  if (completeness(cv) < 30) return NextResponse.json({ error: "cv_incomplete" }, { status: 400 });
  const lang = p?.lang === "en" ? "en" : "vi";
  const prefs = parsePrefs(p?.preferences);
  const n = Array.isArray(body.job_ids) && body.job_ids.length ? Math.min(8, body.job_ids.length) : 16;
  const over = await take(supabase, user, "score", n);
  if (over) return NextResponse.json(over, { status: 429 });
  if (Array.isArray(body.job_ids) && body.job_ids.length) {
    const results = await scoreSpecific(supabase, user.id, cv, prefs, lang, body.job_ids.map(String));
    return NextResponse.json({ scored: results.length, results });
  }
  const results = await scoreForUser(supabase, user.id, cv, prefs, lang, 16);
  return NextResponse.json({ scored: results.length, results });
});
