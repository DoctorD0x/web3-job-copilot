import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { Prefs } from "@/lib/prefs";
import { route } from "@/lib/http";

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { data: cur } = await supabase.from("profiles").select("preferences").eq("id", user.id).maybeSingle();
  // Merge so fields this form doesn't show (alerts, onboarding) survive.
  const prefs = Prefs.parse({ ...((cur?.preferences as object) || {}), ...(await req.json()) });
  const { error } = await supabase.from("profiles").upsert({ id: user.id, preferences: prefs, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
});
