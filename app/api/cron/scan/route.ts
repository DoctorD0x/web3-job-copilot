import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { scanAll } from "@/lib/sources";
import { parseCV, completeness } from "@/lib/cv";
import { parsePrefs } from "@/lib/prefs";
import { scoreForUser } from "@/lib/match";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Unauthorized", { status: 401 });
  const started = Date.now();
  const db = supabaseAdmin();
  const { jobs, report } = await scanAll();
  const now = new Date().toISOString();
  for (let i = 0; i < jobs.length; i += 500) {
    const chunk = jobs.slice(i, i + 500).map((j) => ({ ...j, scraped_at: now, active: true }));
    const { error } = await db.from("jobs").upsert(chunk, { onConflict: "id" });
    if (error) report.push({ name: "db upsert", ok: false, count: 0, error: error.message });
  }
  // Jobs not seen for 10 days are treated as closed.
  await db.from("jobs").update({ active: false }).lt("scraped_at", new Date(Date.now() - 10 * 864e5).toISOString());

  // Score new jobs for users with a usable CV while time allows.
  const { data: users } = await db.from("profiles").select("id,cv,preferences,lang").order("updated_at", { ascending: false }).limit(200);
  let scored = 0;
  for (const u of users || []) {
    if (Date.now() - started > 220_000) break;
    const cv = parseCV(u.cv);
    if (completeness(cv) < 50) continue;
    try { scored += await scoreForUser(db, u.id, cv, parsePrefs(u.preferences), u.lang === "en" ? "en" : "vi", 16); } catch (e) { console.error("score", u.id, e); }
  }
  const summary = { jobs: jobs.length, scored, ms: Date.now() - started, failed: report.filter((r) => !r.ok), sources: report };
  console.log("SCAN REPORT", JSON.stringify(summary));
  return NextResponse.json(summary);
}
