import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { parsePrefs } from "@/lib/prefs";
import { route } from "@/lib/http";

const Body = z.object({ alerts: z.boolean() });

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  const { data: p } = await supabase.from("profiles").select("preferences").eq("id", user.id).maybeSingle();
  const { error } = await supabase.from("profiles").update({ preferences: { ...parsePrefs(p?.preferences), alerts: b.alerts } }).eq("id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
});
