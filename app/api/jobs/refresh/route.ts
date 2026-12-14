import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { runScan, lastScan } from "@/lib/scan";
import { route } from "@/lib/http";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

/** Any signed-in user can fill an empty or stale board; at most once every 6 hours. */
export const POST = route(async () => {
  await requireUser();
  const db = supabaseAdmin();
  const last = await lastScan(db);
  // Sources added in a new release have no jobs yet: scan now instead of waiting for the 6-hour window.
  const { data: probe } = await db.from("jobs").select("id").in("source", ["himalayas", "jobicy", "remoteok", "arbeitnow"]).limit(1);
  const missingNew = !probe?.length;
  if (!missingNew && last && Date.now() - new Date(last).getTime() < 6 * 36e5) return NextResponse.json({ fresh: true, last });
  const { jobs, report } = await runScan(db);
  const failed = report.filter((r) => !r.ok);
  console.log("SCAN REPORT", JSON.stringify({ jobs, failed, sources: report, by: "refresh" }));
  if (!jobs && failed.some((f) => f.name === "db upsert")) return NextResponse.json({ error: failed.find((f) => f.name === "db upsert")?.error }, { status: 500 });
  return NextResponse.json({ jobs, failed: failed.length });
});
