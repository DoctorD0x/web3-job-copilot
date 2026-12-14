import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
export const FAST_MODEL = process.env.ANTHROPIC_FAST_MODEL || "claude-haiku-5-5";

let client: Anthropic | null = null;
export function ai(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

/**
 * Ask Claude for structured output by forcing a single tool call whose
 * input schema is the shape we want back.
 */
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
  const res = await ai().messages.create({
    model: opts.model || MODEL,
    max_tokens: opts.maxTokens || 4000,
    system: opts.system,
    tools: [{ name: opts.name, description: "Return the result in this exact shape.", input_schema: opts.schema as Anthropic.Tool.InputSchema }],
    tool_choice: { type: "tool", name: opts.name },
    // Forced tool use and extended thinking don't mix; keep these calls plain.
    thinking: { type: "disabled" },
    messages: [{ role: "user", content: opts.blocks?.length ? [...opts.blocks, { type: "text", text: opts.prompt }] : opts.prompt }],
  });
  const block = res.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("No structured output");
  return block.input as T;
}

export const langName = (l: "vi" | "en") => (l === "vi" ? "Vietnamese" : "English");
