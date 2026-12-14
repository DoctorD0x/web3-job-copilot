import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";
import { stripDashes } from "@/lib/writing";
import { waitUntil } from "@vercel/functions";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { runApplication, type ApplySource } from "@/lib/apply-run";
import { createInterviewSet } from "@/lib/interview-run";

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
  // Invited to interview: prepare a question set in the background if there is none yet.
  if (b.status === "interview") {
    const { data: sets } = await supabase.from("interview_sets").select("id").eq("application_id", params.id).limit(1);
    if (!sets?.length) waitUntil(createInterviewSet(supabaseAdmin(), user.id, params.id, { round: "First round", answerLang: "en" }).catch((e) => console.error("auto interview", e)));
  }
  return NextResponse.json({ ok: true });
});

/** Retry a failed background write. */
export const POST = route(async (_req: Request, { params }: { params: { id: string } }) => {
  const { supabase, user } = await requireUser();
  const { data: a } = await supabase.from("applications").select("id,status,analysis").eq("id", params.id).eq("user_id", user.id).maybeSingle();
  const src = (a?.analysis as { _source?: ApplySource } | null)?._source;
  if (!a || a.status !== "failed" || !src) return NextResponse.json({ error: "not_retryable" }, { status: 400 });
  await supabase.from("applications").update({ status: "generating", analysis: { _source: src } }).eq("id", a.id);
  waitUntil(runApplication(supabaseAdmin(), user.id, a.id, src));
  return NextResponse.json({ ok: true });
});

export const DELETE = route(async (_req: Request, { params }: { params: { id: string } }) => {
  const { supabase, user } = await requireUser();
  await supabase.from("applications").delete().eq("id", params.id).eq("user_id", user.id);
  return NextResponse.json({ ok: true });
});
