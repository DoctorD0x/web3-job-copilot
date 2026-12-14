import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { moledaoDescription } from "@/lib/sources/boards";
import { route } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Full description for the job panel. Moledao rows are fetched on demand. */
export const GET = route(async (req: Request) => {
  const { supabase } = await requireUser();
  const id = new URL(req.url).searchParams.get("id") || "";
  const { data: j } = await supabase.from("jobs").select("id,description").eq("id", id).maybeSingle();
  if (!j) return NextResponse.json({ error: "not_found" }, { status: 404 });
  let description = j.description as string | null;
  if (!description && j.id.startsWith("mole:")) description = await moledaoDescription(j.id.slice(5)).catch(() => null);
  return NextResponse.json({ description });
});
