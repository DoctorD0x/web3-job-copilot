import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";
import { take } from "@/lib/usage";
import { createInterviewSet } from "@/lib/interview-run";

export const maxDuration = 300;
const Body = z.object({ application_id: z.string().uuid(), round: z.string().max(200).default("First round"), interviewer: z.string().max(400).optional(), answerLang: z.enum(["en", "vi"]).default("en") });

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  const over = await take(supabase, user, "interview");
  if (over) return NextResponse.json(over, { status: 429 });
  try {
    const id = await createInterviewSet(supabase, user.id, b.application_id, b);
    return NextResponse.json({ id });
  } catch (e) {
    const m = e instanceof Error ? e.message : "failed";
    return NextResponse.json({ error: m }, { status: m === "not_found" ? 404 : 400 });
  }
});
