import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { route } from "@/lib/http";
import { parseCV, completeness } from "@/lib/cv";
import { parsePrefs } from "@/lib/prefs";
import { tailor } from "@/lib/generate";
import { moledaoDescription } from "@/lib/sources/boards";

export const maxDuration = 120;

const Body = z.union([
  z.object({ job_id: z.string() }),
  z.object({ company: z.string().min(1), title: z.string().min(1), jd: z.string().min(80) }),
]);

export const POST = route(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const body = Body.parse(await req.json());
  const { data: p } = await supabase.from("profiles").select("cv,preferences,lang").eq("id", user.id).single();
  const cv = parseCV(p?.cv);
  if (completeness(cv) < 30) return NextResponse.json({ error: "cv_incomplete" }, { status: 400 });

  let job: { company: string; title: string; jd: string; job_id: string | null };
  if ("job_id" in body) {
    const { data: j } = await supabase.from("jobs").select("id,company,title,location,description,url,salary").eq("id", body.job_id).single();
    if (!j) return NextResponse.json({ error: "job_not_found" }, { status: 404 });
    let desc = j.description as string | null;
    if (!desc && j.id.startsWith("mole:")) { desc = await moledaoDescription(j.id.slice(5)).catch(() => null); }
    job = { job_id: j.id, company: j.company, title: j.title, jd: `${j.title}\nLocation: ${j.location || "?"}${j.salary ? `\nSalary: ${j.salary}` : ""}\nURL: ${j.url}\n\n${desc || "(No description available. Work from the title and company.)"}` };
  } else job = { ...body, job_id: null };

  const out = await tailor(cv, parsePrefs(p?.preferences), job, p?.lang === "en" ? "en" : "vi");
  const { data: row, error } = await supabase.from("applications").insert({
    user_id: user.id, job_id: job.job_id, company: job.company, title: job.title, jd: job.jd, analysis: out.analysis, cv: out.cv, cover_letter: out.cover_letter,
  }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (job.job_id) await supabase.from("job_matches").update({ status: "saved" }).eq("user_id", user.id).eq("job_id", job.job_id).eq("status", "new");
  return NextResponse.json({ id: row.id });
});
