import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";
import { structured, MODEL, langName } from "@/lib/ai";
import { parseCV, cvToText } from "@/lib/cv";
import { WRITING_RULES, deepStrip } from "@/lib/writing";
import type { QSet } from "@/lib/interview";

export const maxDuration = 120;
const Body = z.object({ application_id: z.string().uuid(), round: z.string().max(200).default("First round"), interviewer: z.string().max(400).optional(), answerLang: z.enum(["en", "vi"]).default("en") });

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  const { data: app } = await supabase.from("applications").select("id,company,title,jd,analysis").eq("id", b.application_id).eq("user_id", user.id).single();
  if (!app) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const { data: p } = await supabase.from("profiles").select("cv,lang").eq("id", user.id).single();
  const lang = p?.lang === "en" ? "en" : "vi";
  const cv = parseCV(p?.cv);

  const set = await structured<QSet>({
    model: MODEL, name: "interview_set", maxTokens: 9000,
    system: `You are an interview coach preparing a candidate for one specific interview round.
Notes for the candidate (brief, why, points, traps) are in ${langName(lang)}. Questions, the pitch, model answers and questions to ask are in ${langName(b.answerLang)}, the language of the interview.
Write 12 to 14 questions this interviewer is likely to ask in this round, ordered as the interview would flow: intro, motivation, experience deep dives, role-specific and case questions, behavioral, logistics (salary, notice, location or work authorization if relevant).
Model answers: first person, spoken style, 60 to 120 seconds when read aloud, built only from the candidate's real facts with numbers. Use STAR for behavioral questions. If a needed fact is missing write [fill in: ...].
"seconds" is the target answer length. "points" are 2 to 4 must-hit points. Respect every rule the user set (NDAs: results only).
${WRITING_RULES}`,
    prompt: `CANDIDATE\n${cvToText(cv)}\n\nROLE: ${app.title} at ${app.company}\nROUND: ${b.round}\nINTERVIEWER: ${b.interviewer || "unknown"}\n\nJD\n${(app.jd || "").slice(0, 10000)}\n\nPRIOR BREAKDOWN\n${JSON.stringify(app.analysis).slice(0, 4000)}`,
    schema: {
      type: "object",
      properties: {
        brief: { type: "object", properties: { company: { type: "string" }, role: { type: "string" }, interviewer: { type: "string" }, format: { type: "string" }, whatTheyTest: { type: "array", items: { type: "string" } } }, required: ["company", "role", "interviewer", "format", "whatTheyTest"] },
        pitch: { type: "string", description: "60 second self introduction." },
        questions: { type: "array", items: { type: "object", properties: {
          id: { type: "string" }, q: { type: "string" }, category: { type: "string", enum: ["intro", "motivation", "experience", "role", "case", "behavioral", "logistics"] },
          why: { type: "string" }, points: { type: "array", items: { type: "string" } }, model: { type: "string" }, seconds: { type: "integer" },
        }, required: ["id", "q", "category", "why", "points", "model", "seconds"] } },
        ask: { type: "array", items: { type: "string" }, description: "4 sharp questions for the candidate to ask." },
        traps: { type: "array", items: { type: "string" }, description: "Things to avoid saying in this round." },
      },
      required: ["brief", "pitch", "questions", "ask", "traps"],
    },
  });
  const data = deepStrip(set);
  data.questions = data.questions.map((q, i) => ({ ...q, id: `q${i + 1}` }));
  const { data: row, error } = await supabase.from("interview_sets").insert({ user_id: user.id, application_id: app.id, company: app.company, round: b.round, data }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ id: row.id });
});
