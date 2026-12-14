import type { SupabaseClient } from "@supabase/supabase-js";
import { parsePrefs } from "@/lib/prefs";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://web3-job-copilot.vercel.app";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Send one email through Resend. Returns false when email is not configured. */
export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.ALERT_FROM_EMAIL || "Job Copilot <onboarding@resend.dev>", to, subject, html }),
  });
  if (!r.ok) throw new Error(`resend ${r.status} ${(await r.text()).slice(0, 200)}`);
  return true;
}

type Row = { job_id: string; score: number; verdict: string | null; jobs: { title: string; company: string; location: string | null; url: string } | null };

function render(lang: "vi" | "en", rows: Row[]) {
  const t = lang === "vi"
    ? { h: `${rows.length} job mới hợp với bạn`, sub: "AI đã chấm điểm theo CV của bạn.", open: "Xem và viết CV cho job này", all: "Xem tất cả job", off: "Tắt email này" }
    : { h: `${rows.length} new jobs that fit you`, sub: "Scored by the AI against your CV.", open: "View and write a CV for it", all: "See all jobs", off: "Turn off these emails" };
  const items = rows.map((r) => `
    <tr><td style="padding:14px 0;border-bottom:1px solid #E2E5EB">
      <div style="font:600 16px system-ui,sans-serif;color:#161A23">${esc(r.jobs?.title || "")} <span style="color:#2B4DD8">· ${r.score}</span></div>
      <div style="font:14px system-ui,sans-serif;color:#4A5160">${esc(r.jobs?.company || "")}${r.jobs?.location ? ` · ${esc(r.jobs.location)}` : ""}</div>
      ${r.verdict ? `<div style="font:14px system-ui,sans-serif;color:#161A23;margin-top:6px">${esc(r.verdict)}</div>` : ""}
      <a href="${SITE}/jobs" style="font:600 14px system-ui,sans-serif;color:#2B4DD8;display:inline-block;margin-top:6px">${t.open} →</a>
    </td></tr>`).join("");
  return { subject: t.h, html: `<div style="max-width:560px;margin:0 auto;padding:24px">
    <h1 style="font:800 22px system-ui,sans-serif;color:#161A23;margin:0">${t.h}</h1>
    <p style="font:14px system-ui,sans-serif;color:#4A5160">${t.sub}</p>
    <table width="100%" cellspacing="0" cellpadding="0">${items}</table>
    <p style="margin-top:20px"><a href="${SITE}/jobs" style="background:#2B4DD8;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font:600 14px system-ui,sans-serif">${t.all}</a></p>
    <p style="font:12px system-ui,sans-serif;color:#7A8191;margin-top:24px"><a href="${SITE}/settings" style="color:#7A8191">${t.off}</a></p>
  </div>` };
}

/** Email each user their new matches scoring 60+ since the last alert. Returns how many emails went out. */
export async function sendAlerts(db: SupabaseClient, deadline: number): Promise<{ sent: number; skipped: string }> {
  if (!process.env.RESEND_API_KEY) return { sent: 0, skipped: "RESEND_API_KEY not set" };
  const emails = new Map<string, string>();
  for (let page = 1; page <= 10; page++) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    for (const u of data?.users || []) if (u.email) emails.set(u.id, u.email);
    if (!data || data.users.length < 1000) break;
  }
  const { data: profiles } = await db.from("profiles").select("id,lang,preferences");
  let sent = 0;
  for (const p of profiles || []) {
    if (Date.now() > deadline) break;
    const prefs = parsePrefs(p.preferences);
    const to = emails.get(p.id);
    if (!prefs.alerts || !to) continue;
    const since = prefs.alertedAt || new Date(Date.now() - 864e5).toISOString();
    const { data: rows } = await db.from("job_matches").select("job_id,score,verdict,jobs(title,company,location,url)")
      .eq("user_id", p.id).eq("status", "new").gte("score", 60).gt("created_at", since).order("score", { ascending: false }).limit(5);
    if (!rows?.length) continue;
    const lang = p.lang === "en" ? "en" : "vi";
    const { subject, html } = render(lang, rows as unknown as Row[]);
    try {
      await sendEmail(to, subject, html);
      sent++;
      await db.from("profiles").update({ preferences: { ...prefs, alertedAt: new Date().toISOString() } }).eq("id", p.id);
    } catch (e) { console.error("alert", p.id, e); }
  }
  return { sent, skipped: "" };
}
