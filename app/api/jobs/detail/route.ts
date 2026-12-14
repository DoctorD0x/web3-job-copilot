import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { moledaoDescription } from "@/lib/sources/boards";
import { getSummaries, saveSummaries, summarize } from "@/lib/summaries";
import { getLang } from "@/lib/i18n";
import { route } from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Full description plus a short AI summary (made once per job and language, then cached). */
export const GET = route(async (req: Request) => {
  const { supabase } = await requireUser();
  const id = new URL(req.url).searchParams.get("id") || "";
  const lang = getLang();
  const { data: j } = await supabase.from("jobs").select("id,title,company,location,description").eq("id", id).maybeSingle();
  if (!j) return NextResponse.json({ error: "not_found" }, { status: 404 });
  let description = j.description as string | null;
  if (!description && j.id.startsWith("mole:")) description = await moledaoDescription(j.id.slice(5)).catch(() => null);
  let summary = (await getSummaries(supabase, [j.id], lang))[j.id] || null;
  if (!summary && description) {
    summary = await summarize({ ...j, description }, lang).catch(() => null);
    if (summary) await saveSummaries([{ job_id: j.id, summary }], lang);
  }
  return NextResponse.json({ description, summary });
});
