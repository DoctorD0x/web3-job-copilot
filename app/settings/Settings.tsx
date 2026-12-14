"use client";
import { useState } from "react";
import type { Lang } from "@/lib/i18n";

const C = {
  vi: { title: "Cài đặt", alerts: "Email Job Alert mỗi sáng", alertsSub: (e: string) => `Gửi tới ${e} khi có job mới hợp với bạn từ 60 điểm.`, on: "Đang bật", off: "Đang tắt",
    usage: "Lượt AI tháng này (gói miễn phí)", kinds: { application: "Hồ sơ ứng tuyển", score: "Job được chấm điểm", chat: "Tin nhắn với AI dựng CV", interview: "Bộ câu hỏi phỏng vấn" } as Record<string, string>,
    unlimited: "không giới hạn", reset: "Lượt được làm mới vào ngày 1 mỗi tháng." },
  en: { title: "Settings", alerts: "Morning Job Alert email", alertsSub: (e: string) => `Sent to ${e} when new jobs score 60+ for you.`, on: "On", off: "Off",
    usage: "AI usage this month (free plan)", kinds: { application: "Applications", score: "Jobs scored", chat: "CV chat messages", interview: "Interview question sets" } as Record<string, string>,
    unlimited: "unlimited", reset: "Usage resets on the 1st of each month." },
};

export default function Settings({ lang, email, alerts: a0, usage }: { lang: Lang; email: string; alerts: boolean; usage: { kind: string; used: number; limit: number }[] }) {
  const c = C[lang];
  const [alerts, setAlerts] = useState(a0);
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid max-w-2xl gap-5">
      <h1>{c.title}</h1>
      <section className="sheet flex items-center justify-between gap-4">
        <div><h2 className="text-base">{c.alerts}</h2><p className="text-sm text-ink-soft">{c.alertsSub(email)}</p></div>
        <button role="switch" aria-checked={alerts} disabled={busy} onClick={async () => {
          setBusy(true); const v = !alerts; setAlerts(v);
          const r = await fetch("/api/settings", { method: "POST", body: JSON.stringify({ alerts: v }) });
          if (!r.ok) setAlerts(!v); setBusy(false);
        }} className={`relative h-7 w-12 shrink-0 rounded-full transition ${alerts ? "bg-brand" : "bg-line"}`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${alerts ? "left-6" : "left-1"}`} />
          <span className="sr-only">{alerts ? c.on : c.off}</span>
        </button>
      </section>
      <section className="sheet grid gap-3">
        <h2 className="text-base">{c.usage}</h2>
        {usage.map((u) => (
          <div key={u.kind} className="grid gap-1">
            <div className="flex justify-between text-sm"><span>{c.kinds[u.kind] || u.kind}</span><span className="num text-ink-soft">{u.used} / {u.limit > 0 ? u.limit : c.unlimited}</span></div>
            {u.limit > 0 && <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className={`h-full ${u.used >= u.limit ? "bg-bad" : "bg-brand"}`} style={{ width: `${Math.min(100, (u.used / u.limit) * 100)}%` }} /></div>}
          </div>
        ))}
        <p className="text-xs text-ink-mute">{c.reset}</p>
      </section>
    </div>
  );
}
