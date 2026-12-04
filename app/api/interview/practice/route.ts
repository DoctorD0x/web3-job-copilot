import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";
import { structured, FAST_MODEL, langName } from "@/lib/ai";
import { parseCV, cvToText } from "@/lib/cv";
import { deepStrip } from "@/lib/writing";
import type { Feedback, QSet } from "@/lib/interview";

export const maxDuration = 60;
const Body = z.object({ set_id: z.string().uuid(), qid: z.string(), answer: z.string().min(3).max(8000), seconds: z.number().min(0).max(1200) });

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  const { data: s } = await supabase.from("interview_sets").select("id,company,data").eq("id", b.set_id).eq("user_id", user.id).single();
  if (!s) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const q = (s.data as QSet).questions.find((x) => x.id === b.qid);
  if (!q) return NextResponse.json({ error: "no_question" }, { status: 404 });
  const { data: p } = await supabase.from("profiles").select("cv,lang").eq("id", user.id).single();
  const lang = p?.lang === "en" ? "en" : "vi";
  const words = b.answer.trim().split(/\s+/).length;
  const secs = b.seconds || Math.round((words / 140) * 60);

  const fb = await structured<Feedback>({
    model: FAST_MODEL, name: "answer_feedback", maxTokens: 2000,
    system: `You are a demanding but fair interviewer giving feedback on one practice answer. Feedback text in ${langName(lang)}; the rewrite in the language of the answer.
Score 0 to 100 on: answers the actual question, hits the must-hit points, concrete numbers from the candidate's real record, clear structure (STAR for behavioral), length close to target, confident spoken tone.
Penalize: going over target by more than 40%, very short answers, filler, vague claims, invented facts, breaking the user's rules (NDAs).
"missing": must-hit points not covered. "rewrite": a tighter version of THEIR answer using only facts they said or that are in the profile.`,
    prompt: `PROFILE\n${cvToText(parseCV(p?.cv))}\n\nQUESTION (${s.company}): ${q.q}\nMust-hit points: ${q.points.join("; ")}\nTarget: ${q.seconds}s\n\nANSWER (${secs}s, ${words} words)\n${b.answer}`,
    schema: { type: "object", properties: { score: { type: "integer", minimum: 0, maximum: 100 }, verdict: { type: "string" }, strengths: { type: "array", items: { type: "string" } }, fixes: { type: "array", items: { type: "string" } }, missing: { type: "array", items: { type: "string" } }, rewrite: { type: "string" } }, required: ["score", "verdict", "strengths", "fixes", "missing", "rewrite"] },
  });
  const feedback = deepStrip(fb);
  await supabase.from("practice_attempts").insert({ user_id: user.id, set_id: s.id, question: q.id, answer: b.answer, feedback: { ...feedback, seconds: secs }, score: feedback.score });
  return NextResponse.json({ feedback, seconds: secs });
});
