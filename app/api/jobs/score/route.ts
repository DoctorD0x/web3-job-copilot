import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { parseCV, completeness } from "@/lib/cv";
import { parsePrefs } from "@/lib/prefs";
import { scoreForUser } from "@/lib/match";
import { route } from "@/lib/http";

export const maxDuration = 60;

export const POST = route(async () => {
  const { supabase, user } = await requireUser();
  const { data: p } = await supabase.from("profiles").select("cv,preferences,lang").eq("id", user.id).single();
  const cv = parseCV(p?.cv);
  if (completeness(cv) < 30) return NextResponse.json({ error: "cv_incomplete" }, { status: 400 });
  const n = await scoreForUser(supabase, user.id, cv, parsePrefs(p?.preferences), p?.lang === "en" ? "en" : "vi", 16);
  return NextResponse.json({ scored: n });
});
