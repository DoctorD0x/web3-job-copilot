import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";
import { stripDashes } from "@/lib/writing";

const Patch = z.object({
  cover_letter: z.string().optional(),
  status: z.enum(["draft", "applied", "interview", "offer", "rejected"]).optional(),
  interview_at: z.string().nullable().optional(),
  notes: z.string().optional(),
});

export const PATCH = route(async (req: Request, { params }: { params: { id: string } }) => {
  const { supabase, user } = await requireUser();
  const b = Patch.parse(await req.json());
  if (b.cover_letter) b.cover_letter = stripDashes(b.cover_letter);
  const { data: app, error } = await supabase.from("applications").update(b).eq("id", params.id).eq("user_id", user.id).select("job_id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (b.status && b.status !== "draft" && app?.job_id) await supabase.from("job_matches").update({ status: b.status }).eq("user_id", user.id).eq("job_id", app.job_id);
  return NextResponse.json({ ok: true });
});

export const DELETE = route(async (_req: Request, { params }: { params: { id: string } }) => {
  const { supabase, user } = await requireUser();
  await supabase.from("applications").delete().eq("id", params.id).eq("user_id", user.id);
  return NextResponse.json({ ok: true });
});
