import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
export const FAST_MODEL = process.env.ANTHROPIC_FAST_MODEL || "claude-haiku-5-5";

let client: Anthropic | null = null;
export function ai(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

/**
 * How to switch thinking off. Newer models want {type:"between_tools"} and reject
 * {type:"disabled"}; older ones are the other way round. We try in order and
 * remember what worked, so a model change never breaks the app again.
 */
type ThinkOff = { type: string } | undefined;
const OFF_OPTIONS: ThinkOff[] = [{ type: "between_tools" }, { type: "disabled" }, undefined];
let offIndex = 0;
const isThinkingError = (e: unknown) => e instanceof Anthropic.APIError && e.status === 400 && /thinking/i.test(e.message);

export async function withThinkingOff<T>(run: (thinking: ThinkOff) => Promise<T>): Promise<T> {
  for (let i = offIndex; i < OFF_OPTIONS.length; i++) {
    try {
      const out = await run(OFF_OPTIONS[i]);
      offIndex = i;
      return out;
    } catch (e) {
      if (!isThinkingError(e) || i === OFF_OPTIONS.length - 1) throw e;
    }
  }
  throw new Error("unreachable");
}

/** Spread into a request: `...thinkingParam(t)`. */
export const thinkingParam = (t: ThinkOff) => (t ? { thinking: t as unknown as Anthropic.ThinkingConfigParam } : {});

/**
 * Ask Claude for structured output through a single tool whose input schema is
 * the shape we want back. Newer models refuse a forced tool_choice, so we let
 * the model call the tool itself (tool_choice auto), nudge once if it doesn't,
 * and as a last resort read JSON from its text.
 */
let forceToolOk = true;
const isToolChoiceError = (e: unknown) => e instanceof Anthropic.APIError && e.status === 400 && /tool_choice/i.test(e.message);

function jsonFromText(t: string): unknown {
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/) || t.match(/(\{[\s\S]*\})/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

export async function structured<T>(opts: {
  system: string;
  prompt: string;
  /** Extra content blocks (e.g. a PDF document) placed before the prompt. */
  blocks?: Anthropic.ContentBlockParam[];
  name: string;
  schema: Record<string, unknown>;
  model?: string;
  maxTokens?: number;
}): Promise<T> {
  const tool: Anthropic.Tool = { name: opts.name, description: "Return the result in this exact shape. Always call this tool exactly once.", input_schema: opts.schema as Anthropic.Tool.InputSchema };
  const system = `${opts.system}\n\nReturn your answer only by calling the \`${opts.name}\` tool once, with every required field filled.`;
  const first: Anthropic.MessageParam = { role: "user", content: opts.blocks?.length ? [...opts.blocks, { type: "text", text: opts.prompt }] : opts.prompt };

  const call = (messages: Anthropic.MessageParam[], force: boolean) => withThinkingOff((t) => ai().messages.create({
    ...thinkingParam(t),
    model: opts.model || MODEL,
    max_tokens: opts.maxTokens || 4000,
    system,
    tools: [tool],
    tool_choice: force ? { type: "tool", name: opts.name } : { type: "auto" },
    messages,
  }));

  let res: Anthropic.Message;
  if (forceToolOk) {
    try { res = await call([first], true); }
    catch (e) { if (!isToolChoiceError(e)) throw e; forceToolOk = false; res = await call([first], false); }
  } else res = await call([first], false);

  let block = res.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use" && b.name === opts.name);
  if (!block) {
    const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n");
    const parsed = jsonFromText(text);
    if (parsed && typeof parsed === "object") return parsed as T;
    // The model answered without the tool. Ask once more, plainly.
    const prior = res.content.filter((b) => b.type === "text" || b.type === "thinking" || b.type === "redacted_thinking") as Anthropic.ContentBlockParam[];
    const retry: Anthropic.MessageParam[] = prior.length
      ? [first, { role: "assistant", content: prior }, { role: "user", content: `Now call the ${opts.name} tool with the result.` }]
      : [first];
    const again = await call(retry, false);
    block = again.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use" && b.name === opts.name);
    if (!block) {
      const p2 = jsonFromText(again.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n"));
      if (p2 && typeof p2 === "object") return p2 as T;
      throw new Error("No structured output");
    }
  }
  return block.input as T;
}

export const langName = (l: "vi" | "en") => (l === "vi" ? "Vietnamese" : "English");
