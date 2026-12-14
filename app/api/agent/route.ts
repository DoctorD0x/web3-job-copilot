import { NextResponse } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import { ai, withThinkingOff, thinkingParam, MODEL, langName } from "@/lib/ai";
import { requireUser } from "@/lib/supabase/server";
import { CV, parseCV, cvToText, completeness } from "@/lib/cv";
import { deepStrip } from "@/lib/writing";
import { cvFieldsSchema } from "@/lib/cv-schema";
import { take } from "@/lib/usage";

export const maxDuration = 300;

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

type Ev = { t: "text"; v: string } | { t: "status"; v: string } | { t: "done"; reply: string; cv: unknown; completeness: number } | { t: "error"; v: string };

/** Streams NDJSON events so the reply appears word by word instead of after the whole tool loop. */
export async function POST(req: Request) {
  let ctx: Awaited<ReturnType<typeof requireUser>>;
  try { ctx = await requireUser(); } catch (e) { if (e instanceof Response) return e; throw e; }
  const { supabase, user } = ctx;
  const { message, lang = "vi" } = await req.json().catch(() => ({}));
  if (!message || typeof message !== "string") return NextResponse.json({ error: "empty" }, { status: 400 });
  const over = await take(supabase, user, "chat");
  if (over) return NextResponse.json(over, { status: 429 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (e: Ev) => ctrl.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        const [{ data: prof, error: pe }, { data: hist }] = await Promise.all([
          supabase.from("profiles").select("cv").eq("id", user.id).maybeSingle(),
          supabase.from("chat_messages").select("role,content").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
        ]);
        if (pe) throw new Error(`db: ${pe.message}`);
        let cv = parseCV(prof?.cv);
        const messages: Anthropic.MessageParam[] = (hist || []).reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
        messages.push({ role: "user", content: message.slice(0, 30000) });

        let reply = "";
        const sys = system(lang, cvToText(cv), completeness(cv));
        for (let i = 0; i < 4; i++) {
          let sawText = false;
          // A rejected thinking setting fails before any text streams, so retrying is safe.
          const res = await withThinkingOff((t) => {
            const st = ai().messages.stream({ ...thinkingParam(t), model: MODEL, max_tokens: 4000, system: sys, tools, messages });
            st.on("text", (d) => { if (!sawText && reply) { send({ t: "text", v: "\n\n" }); reply += "\n\n"; } sawText = true; reply += d; send({ t: "text", v: d }); });
            st.on("contentBlock", (b) => { if (b.type === "tool_use") send({ t: "status", v: "saving" }); });
            return st.finalMessage();
          });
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
        if (e1) throw new Error(`db: ${e1.message}`);
        const { error: e2 } = await supabase.from("chat_messages").insert([
          { user_id: user.id, role: "user", content: message.slice(0, 30000) },
          { user_id: user.id, role: "assistant", content: reply || "OK" },
        ]);
        if (e2) console.error("chat save", e2);
        send({ t: "done", reply, cv, completeness: completeness(cv) });
      } catch (e) {
        console.error("agent", e);
        send({ t: "error", v: e instanceof Error ? e.message : "failed" });
      } finally { ctrl.close(); }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
