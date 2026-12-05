import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";

// Update portfolio settings: handle and public flag.
export async function POST(req: Request) {
  try {
    const { supabase, user } = await requireUser();
    const body = await req.json();
    const patch: Record<string, unknown> = {};
    if (typeof body.handle === "string") {
      const h = body.handle.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
      if (h.length < 3) return NextResponse.json({ error: "handle_short" }, { status: 400 });
      patch.handle = h;
    }
    if (typeof body.portfolio_public === "boolean") patch.portfolio_public = body.portfolio_public;
    if (body.lang === "vi" || body.lang === "en") patch.lang = body.lang;
    const { error } = await supabase.from("profiles").upsert({ id: user.id, ...patch }, { onConflict: "id" });
    if (error) return NextResponse.json({ error: error.code === "23505" ? "handle_taken" : `db: ${error.message}` }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
