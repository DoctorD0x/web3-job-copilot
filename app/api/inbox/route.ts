import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";
import { structured, MODEL, langName } from "@/lib/ai";
import { parseCV, cvToText } from "@/lib/cv";
import { WRITING_RULES, deepStrip } from "@/lib/writing";

export const maxDuration = 60;

export type InboxAnalysis = {
  language: string; translation: string; summary: string; intent: string; asks: string[];
  legitimacy: { score: number; level: "likely_legit" | "unclear" | "suspicious"; flags: string[]; checks: string[] };
  links: { url: string; verdict: "ok" | "check" | "avoid"; why: string }[];
  replies: { label: string; text: string }[];
};

const Body = z.object({ body: z.string().min(5).max(20000), sender: z.string().max(200).optional(), channel: z.string().max(40).optional() });

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const b = Body.parse(await req.json());
  const { data: p } = await supabase.from("profiles").select("cv,lang").eq("id", user.id).single();
  const lang = p?.lang === "en" ? "en" : "vi";
  const cv = parseCV(p?.cv);
  const { data: apps } = await supabase.from("applications").select("company,title,status").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30);

  const a = await structured<InboxAnalysis>({
    model: MODEL, name: "inbox_analysis", maxTokens: 4000,
    system: `You help a job seeker handle a message from a recruiter or company.
Explanations (translation, summary, intent, asks, legitimacy, link notes) are in ${langName(lang)}.
Replies are written in the language of the original message, ready to send as the candidate, short and natural for the channel.
Legitimacy: judge like a careful recruiter. Red flags: asks for payment, deposits, crypto transfers, wallet connections or seed phrases; pushes to Telegram or WhatsApp too early; personal email domains for a big brand; unrealistic pay; links to unknown domains, URL shorteners or lookalike domains; downloads of .exe/.apk/.dmg files or "test software"; vague company. Give concrete checks the user can do (company domain, LinkedIn page, the recruiter's history).
Links: list every URL in the message with a verdict.
Replies: 2 or 3 options with different goals (for example: accept and propose times, ask for details first, polite decline). Never promise facts that are not in the profile. Never include passwords or personal documents.
${WRITING_RULES}`,
    prompt: `CANDIDATE\n${cvToText(cv)}\n\nKNOWN APPLICATIONS\n${(apps || []).map((x) => `${x.title} at ${x.company} (${x.status})`).join("\n") || "none"}\n\nMESSAGE${b.sender ? ` from ${b.sender}` : ""}${b.channel ? ` via ${b.channel}` : ""}\n${b.body}`,
    schema: {
      type: "object",
      properties: {
        language: { type: "string" }, translation: { type: "string", description: "Full translation, or empty if the message is already in the user's language." },
        summary: { type: "string" }, intent: { type: "string" }, asks: { type: "array", items: { type: "string" } },
        legitimacy: { type: "object", properties: { score: { type: "integer", minimum: 0, maximum: 100 }, level: { type: "string", enum: ["likely_legit", "unclear", "suspicious"] }, flags: { type: "array", items: { type: "string" } }, checks: { type: "array", items: { type: "string" } } }, required: ["score", "level", "flags", "checks"] },
        links: { type: "array", items: { type: "object", properties: { url: { type: "string" }, verdict: { type: "string", enum: ["ok", "check", "avoid"] }, why: { type: "string" } }, required: ["url", "verdict", "why"] } },
        replies: { type: "array", items: { type: "object", properties: { label: { type: "string" }, text: { type: "string" } }, required: ["label", "text"] } },
      },
      required: ["language", "translation", "summary", "intent", "asks", "legitimacy", "links", "replies"],
    },
  });
  const analysis = deepStrip(a);
  const { data: row, error } = await supabase.from("inbox_messages").insert({ user_id: user.id, sender: b.sender || null, channel: b.channel || null, body: b.body, analysis }).select("id,created_at").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ id: row.id, created_at: row.created_at, analysis });
});

export const DELETE = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const id = new URL(req.url).searchParams.get("id");
  if (id) await supabase.from("inbox_messages").delete().eq("id", id).eq("user_id", user.id);
  return NextResponse.json({ ok: true });
});
