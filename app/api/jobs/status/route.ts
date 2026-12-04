import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";

const Body = z.object({ job_id: z.string(), status: z.enum(["new", "saved", "applied", "interview", "offer", "rejected", "hidden"]) });

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  const { error } = await supabase.from("job_matches").update({ status: b.status }).eq("user_id", user.id).eq("job_id", b.job_id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
});
