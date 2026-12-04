import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { Prefs } from "@/lib/prefs";
import { route } from "@/lib/http";

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const prefs = Prefs.parse(await req.json());
  const { error } = await supabase.from("profiles").update({ preferences: prefs, updated_at: new Date().toISOString() }).eq("id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
});
