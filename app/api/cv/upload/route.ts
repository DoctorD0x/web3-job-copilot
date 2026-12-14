import { NextResponse } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import { structured, MODEL, langName } from "@/lib/ai";
import { requireUser } from "@/lib/supabase/server";
import { CV, parseCV, completeness, type CVT } from "@/lib/cv";
import { cvFieldsSchema } from "@/lib/cv-schema";
import { deepStrip } from "@/lib/writing";
import { route } from "@/lib/http";

export const maxDuration = 300;

const MAX = 8 * 1024 * 1024;

async function readText(file: File): Promise<{ text?: string; pdf?: string }> {
  const name = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  if (name.endsWith(".pdf") || file.type === "application/pdf") return { pdf: buf.toString("base64") };
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const r = await mammoth.extractRawText({ buffer: buf });
    return { text: r.value };
  }
  if (/\.(txt|md|rtf)$/.test(name) || file.type.startsWith("text/")) return { text: buf.toString("utf8") };
  throw new Error("unsupported");
}

/** Keep what the user already told the agent when the old CV doesn't cover it. */
function merge(cur: CVT, up: Partial<CVT>): CVT {
  const out: Record<string, unknown> = { ...cur };
  for (const [k, v] of Object.entries(up)) {
    if (v == null || v === "" || (Array.isArray(v) && v.length === 0)) continue;
    out[k] = v;
  }
  out.constraints = [...new Set([...(cur.constraints || []), ...((up.constraints as string[]) || [])])];
  out.targetRoles = cur.targetRoles.length ? cur.targetRoles : up.targetRoles || [];
  return CV.parse(out);
}

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const form = await req.formData();
  const file = form.get("file");
  const lang = form.get("lang") === "en" ? "en" : "vi";
  if (!(file instanceof File)) return NextResponse.json({ error: "no_file" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "too_big" }, { status: 400 });

  let src: { text?: string; pdf?: string };
  try { src = await readText(file); } catch { return NextResponse.json({ error: "unsupported" }, { status: 400 }); }
  if (src.text !== undefined && src.text.trim().length < 40) return NextResponse.json({ error: "empty_file" }, { status: 400 });

  const blocks: Anthropic.ContentBlockParam[] = src.pdf ? [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: src.pdf } }] : [];
  const out = await structured<{ fields: Partial<CVT>; summary: string; missing: string[]; question: string }>({
    model: MODEL,
    maxTokens: 8000,
    name: "cv_import",
    system: `You read a candidate's old CV and turn it into structured profile fields.
Copy facts exactly. Never invent numbers, dates, employers or links. Keep CV text in English (translate faithfully if the CV is in another language).
Bullets: results first, keep every number, under 30 words, no em dashes.
Then, in ${langName(lang)}: "summary" is one or two friendly sentences on what you found; "missing" lists up to 4 short things the CV lacks for a strong application (numbers, target role, proof links...); "question" is the single most useful next question to ask the user.`,
    prompt: src.pdf ? `The old CV is the attached PDF (file name: ${file.name}).` : `OLD CV (file: ${file.name})\n\n${src.text!.slice(0, 60000)}`,
    blocks,
    schema: {
      type: "object",
      properties: { fields: cvFieldsSchema, summary: { type: "string" }, missing: { type: "array", items: { type: "string" } }, question: { type: "string" } },
      required: ["fields", "summary", "missing", "question"],
    },
  });

  const { data: prof } = await supabase.from("profiles").select("cv").eq("id", user.id).maybeSingle();
  let cv: CVT;
  try { cv = merge(parseCV(prof?.cv), deepStrip(out.fields || {}) as Partial<CVT>); }
  catch { return NextResponse.json({ error: "parse_failed" }, { status: 422 }); }

  const { error } = await supabase.from("profiles").upsert({ id: user.id, cv, full_name: cv.name ?? null, headline: cv.headline ?? null, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) return NextResponse.json({ error: `db: ${error.message}` }, { status: 500 });

  const head = lang === "vi" ? "Còn thiếu" : "Still missing";
  const reply = [out.summary, out.missing?.length ? `${head}:\n${out.missing.map((m) => `- ${m}`).join("\n")}` : "", out.question].filter(Boolean).join("\n\n");
  const userNote = lang === "vi" ? `Đã tải lên CV cũ: ${file.name}` : `Uploaded old CV: ${file.name}`;
  await supabase.from("chat_messages").insert([
    { user_id: user.id, role: "user", content: userNote },
    { user_id: user.id, role: "assistant", content: reply },
  ]);
  return NextResponse.json({ cv, completeness: completeness(cv), reply, userNote });
});
