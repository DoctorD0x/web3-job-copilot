import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendAlerts } from "@/lib/alerts";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

/** Daily Job Alert emails. Runs after the scan so new matches are already scored. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Unauthorized", { status: 401 });
  const r = await sendAlerts(supabaseAdmin(), Date.now() + 270_000);
  console.log("ALERTS", JSON.stringify(r));
  return NextResponse.json(r);
}
