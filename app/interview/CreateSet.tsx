"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export default function CreateSet({ d, lang, apps, preselect }: { d: Record<string, string>; lang: Lang; apps: { id: string; company: string; title: string }[]; preselect?: string }) {
  const router = useRouter();
  const [app, setApp] = useState(preselect && apps.some((a) => a.id === preselect) ? preselect : apps[0].id);
  const [round, setRound] = useState(lang === "vi" ? "Vòng 1 với HR" : "First round with HR");
  const [who, setWho] = useState("");
  const [answerLang, setAnswerLang] = useState<"en" | "vi">("en");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    const r = await fetch("/api/interview", { method: "POST", body: JSON.stringify({ application_id: app, round, interviewer: who || undefined, answerLang }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/interview/${j.id}`); else { setBusy(false); setErr(d.error); }
  }
  return (
    <form className="sheet grid gap-3" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1"><span className="caption">{d.navApply}</span>
          <select className="input" value={app} onChange={(e) => setApp(e.target.value)}>{apps.map((a) => <option key={a.id} value={a.id}>{a.title}, {a.company}</option>)}</select>
        </label>
        <label className="grid gap-1"><span className="caption">{d.round}</span><input className="input" value={round} onChange={(e) => setRound(e.target.value)} /></label>
        <label className="grid gap-1"><span className="caption">{lang === "vi" ? "Người phỏng vấn (tên, chức danh, nếu biết)" : "Interviewer (name and title, if known)"}</span><input className="input" value={who} onChange={(e) => setWho(e.target.value)} /></label>
        <label className="grid gap-1"><span className="caption">{lang === "vi" ? "Ngôn ngữ phỏng vấn" : "Interview language"}</span>
          <select className="input" value={answerLang} onChange={(e) => setAnswerLang(e.target.value as "en" | "vi")}><option value="en">English</option><option value="vi">Tiếng Việt</option></select>
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={busy}>{busy ? d.generating : d.createSet}</button>
        {err && <span className="text-sm text-bad">{err}</span>}
      </div>
    </form>
  );
}
