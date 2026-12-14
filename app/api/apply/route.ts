import { NextResponse } from "next/server";
import { z } from "zod";
import { waitUntil } from "@vercel/functions";
import { requireUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { route } from "@/lib/http";
import { parseCV, completeness } from "@/lib/cv";
import { take } from "@/lib/usage";
import { runApplication, type ApplySource } from "@/lib/apply-run";

export const maxDuration = 300;

const Body = z.union([
  z.object({ job_id: z.string() }),
  z.object({ link: z.string().url(), company: z.string().optional(), title: z.string().optional() }),
  z.object({ company: z.string().optional(), title: z.string().optional(), jd: z.string().min(80) }),
]);

/** Saves the application at once (status "generating") and writes it in the background, so the user never waits on this request. */
export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const src = Body.parse(await req.json()) as ApplySource;
  const { data: p } = await supabase.from("profiles").select("cv").eq("id", user.id).single();
  if (completeness(parseCV(p?.cv)) < 30) return NextResponse.json({ error: "cv_incomplete" }, { status: 400 });
  const over = await take(supabase, user, "application");
  if (over) return NextResponse.json(over, { status: 429 });

  let placeholder = { company: "…", title: "…" };
  if ("job_id" in src) {
    const { data: j } = await supabase.from("jobs").select("company,title").eq("id", src.job_id).maybeSingle();
    if (!j) return NextResponse.json({ error: "job_not_found" }, { status: 404 });
    placeholder = j;
  } else if ("link" in src) {
    placeholder = { company: src.company || new URL(src.link).hostname.replace(/^www\./, ""), title: src.title || "…" };
  } else placeholder = { company: src.company || "…", title: src.title || "…" };

  const { data: row, error } = await supabase.from("applications").insert({
    user_id: user.id, job_id: "job_id" in src ? src.job_id : null, ...placeholder, status: "generating", analysis: { _source: src },
  }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  waitUntil(runApplication(supabaseAdmin(), user.id, row.id, src));
  return NextResponse.json({ id: row.id });
});
