import { NextResponse } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import { ai, MODEL, langName } from "@/lib/ai";
import { requireUser } from "@/lib/supabase/server";
import { CV, parseCV, cvToText, completeness } from "@/lib/cv";
import { deepStrip } from "@/lib/writing";

export const maxDuration = 60;

const cvFieldsSchema = {
  type: "object",
  description: "Only the fields to change. Arrays replace the whole field, so send the complete updated list.",
  properties: {
    name: { type: "string" }, headline: { type: "string" }, location: { type: "string" }, email: { type: "string" },
    summary: { type: "string" }, years: { type: "number" },
    targetRoles: { type: "array", items: { type: "string" } },
    targetRegions: { type: "array", items: { type: "string" } },
    links: { type: "array", items: { type: "object", properties: { label: { type: "string" }, url: { type: "string" } }, required: ["label", "url"] } },
    experience: {
      type: "array",
      items: {
        type: "object",
        properties: {
          company: { type: "string" }, role: { type: "string" }, location: { type: "string" },
          start: { type: "string" }, end: { type: "string" }, summary: { type: "string" },
          bullets: { type: "array", items: { type: "string" } },
        },
        required: ["company", "role", "bullets"],
      },
    },
    projects: { type: "array", items: { type: "object", properties: { name: { type: "string" }, description: { type: "string" }, url: { type: "string" } }, required: ["name"] } },
    skills: { type: "array", items: { type: "string" } },
    languages: { type: "array", items: { type: "string" } },
    education: { type: "array", items: { type: "object", properties: { school: { type: "string" }, degree: { type: "string" }, years: { type: "string" } }, required: ["school"] } },
    awards: { type: "array", items: { type: "string" } },
    proofs: { type: "array", items: { type: "object", properties: { label: { type: "string" }, url: { type: "string" }, metric: { type: "string" } }, required: ["label"] } },
    constraints: { type: "array", items: { type: "string" }, description: "Rules the user sets, e.g. NDAs, things never to mention, preferred name." },
  },
};

const tools: Anthropic.Tool[] = [
  { name: "update_profile", description: "Save facts to the user's CV. Call it whenever the user gives new or corrected information.", input_schema: { type: "object", properties: { fields: cvFieldsSchema }, required: ["fields"] } },
];

function system(lang: "vi" | "en", cvText: string, pct: number) {
  return `You are the profile agent of Web3 Job Copilot, a career coach for Web3, crypto and fintech job seekers.
Your job: through conversation, build an accurate, strong CV and portfolio for the user.

How to work:
- Reply in ${langName(lang)}. Keep CV content itself in English unless the user asks otherwise.
- Ask one or two focused questions at a time. Prioritise what is missing: target roles, then each job's results with numbers, then proof links.
- Dig for numbers: users, volume, growth, cost per result, team size, budgets, time frames.
- If the user pastes an old CV or LinkedIn text, extract everything into the profile in one update_profile call, then ask about the weakest part.
- Save facts with update_profile as soon as you learn them. Write bullets as results first, with the number, in plain English, under 30 words, no em dashes.
- Never invent or round up facts. If something is unclear, ask.
- If the user mentions an NDA or a sensitive topic, record it under constraints and respect it.
- Be warm and brief. No buzzwords.

Current profile (${pct}% complete):
${cvText || "(empty)"}`;
}

export async function POST(req: Request) {
  try {
    const { supabase, user } = await requireUser();
    const { message, lang = "vi" } = await req.json();
    if (!message || typeof message !== "string") return NextResponse.json({ error: "empty" }, { status: 400 });

    const { data: prof } = await supabase.from("profiles").select("cv").eq("id", user.id).single();
    let cv = parseCV(prof?.cv);
    const { data: hist } = await supabase.from("chat_messages").select("role,content").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
    const messages: Anthropic.MessageParam[] = (hist || []).reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
    messages.push({ role: "user", content: message.slice(0, 20000) });

    let reply = "";
    // The system prompt must stay identical across the tool loop: the model's
    // thinking blocks are bound to it. CV changes reach the model via tool results.
    const sys = system(lang, cvToText(cv), completeness(cv));
    for (let i = 0; i < 4; i++) {
      const res = await ai().messages.create({ model: MODEL, max_tokens: 4000, system: sys, tools, messages });
      const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
      if (text) reply = text;
      const uses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
      if (!uses.length) break;
      messages.push({ role: "assistant", content: res.content });
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const u of uses) {
        const fields = deepStrip((u.input as { fields?: Record<string, unknown> }).fields || {});
        const merged = CV.safeParse({ ...cv, ...fields });
        if (merged.success) { cv = merged.data; results.push({ type: "tool_result", tool_use_id: u.id, content: `Saved. Profile is now ${completeness(cv)}% complete.\n\nCurrent profile:\n${cvToText(cv)}` }); }
        else results.push({ type: "tool_result", tool_use_id: u.id, content: `Not saved: ${merged.error.issues[0]?.message}`, is_error: true });
      }
      messages.push({ role: "user", content: results });
      if (res.stop_reason !== "tool_use") break;
    }

    const { error: e1 } = await supabase.from("profiles").upsert({ id: user.id, cv, full_name: cv.name ?? null, headline: cv.headline ?? null, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (e1) { console.error("profile save", e1); return NextResponse.json({ error: `db: ${e1.message}` }, { status: 500 }); }
    const { error: e2 } = await supabase.from("chat_messages").insert([
      { user_id: user.id, role: "user", content: message.slice(0, 20000) },
      { user_id: user.id, role: "assistant", content: reply || "OK" },
    ]);
    if (e2) console.error("chat save", e2);
    return NextResponse.json({ reply, cv, completeness: completeness(cv) });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error(e);
    return NextResponse.json({ error: `agent: ${e instanceof Error ? e.message : "failed"}` }, { status: 500 });
  }
}
