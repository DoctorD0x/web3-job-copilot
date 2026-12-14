import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";

const Body = z.object({ job_id: z.string(), status: z.enum(["new", "saved", "applied", "interview", "offer", "rejected", "hidden"]) });

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  // Saving or hiding a job that has no score yet creates its row with score -1 (unscored).
  const { data: row } = await supabase.from("job_matches").select("job_id").eq("user_id", user.id).eq("job_id", b.job_id).maybeSingle();
  const { error } = row
    ? await supabase.from("job_matches").update({ status: b.status }).eq("user_id", user.id).eq("job_id", b.job_id)
    : await supabase.from("job_matches").insert({ user_id: user.id, job_id: b.job_id, score: -1, status: b.status });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
});
