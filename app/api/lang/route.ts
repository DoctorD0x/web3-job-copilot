import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { lang } = await req.json().catch(() => ({ lang: "vi" }));
  const res = NextResponse.json({ ok: true });
  res.cookies.set("lang", lang === "en" ? "en" : "vi", { path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
