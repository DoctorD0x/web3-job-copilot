import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { Prefs } from "@/lib/prefs";
import { parseCV, CV } from "@/lib/cv";
import { route } from "@/lib/http";

const Body = z.object({
  targetRoles: z.array(z.string().max(80)).max(6),
  tracks: Prefs.shape.tracks,
  markets: Prefs.shape.markets,
  workAuthCA: Prefs.shape.workAuthCA,
});

/** Save the onboarding answers: target roles go into the CV, the rest into preferences. */
export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  const { data: p } = await supabase.from("profiles").select("cv,preferences").eq("id", user.id).maybeSingle();
  const cv = CV.parse({ ...parseCV(p?.cv), targetRoles: b.targetRoles.map((s) => s.trim()).filter(Boolean) });
  const prefs = Prefs.parse({ ...((p?.preferences as object) || {}), tracks: b.tracks, markets: b.markets, workAuthCA: b.workAuthCA, onboarded: true });
  const { error } = await supabase.from("profiles").upsert({ id: user.id, cv, preferences: prefs, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) return NextResponse.json({ error: `db: ${error.message}` }, { status: 400 });
  return NextResponse.json({ ok: true });
});
