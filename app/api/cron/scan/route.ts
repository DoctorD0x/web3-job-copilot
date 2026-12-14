import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { runScan } from "@/lib/scan";
import { parseCV, completeness } from "@/lib/cv";
import { parsePrefs } from "@/lib/prefs";
import { scoreForUser } from "@/lib/match";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Unauthorized", { status: 401 });
  const started = Date.now();
  const db = supabaseAdmin();
  const { jobs, report } = await runScan(db);

  // Score new jobs for users with a usable CV while time allows.
  const { data: users } = await db.from("profiles").select("id,cv,preferences,lang").order("updated_at", { ascending: false }).limit(200);
  let scored = 0;
  for (const u of users || []) {
    if (Date.now() - started > 220_000) break;
    const cv = parseCV(u.cv);
    if (completeness(cv) < 50) continue;
    try { scored += (await scoreForUser(db, u.id, cv, parsePrefs(u.preferences), u.lang === "en" ? "en" : "vi", 16)).length; } catch (e) { console.error("score", u.id, e); }
  }
  const summary = { jobs, scored, ms: Date.now() - started, failed: report.filter((r) => !r.ok), sources: report };
  console.log("SCAN REPORT", JSON.stringify(summary));
  return NextResponse.json(summary);
}
