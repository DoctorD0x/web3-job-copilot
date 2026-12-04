"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export default function ApplyStart({ d, lang, job }: { d: Record<string, string>; lang: Lang; job: { id: string; company: string; title: string } | null }) {
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const started = useRef(false);

  async function run(body: object) {
    setBusy(true); setErr("");
    const r = await fetch("/api/apply", { method: "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { router.push(`/apply/${j.id}`); return; }
    setBusy(false);
    setErr(j.error === "cv_incomplete" ? (lang === "vi" ? "CV còn thiếu nhiều. Hoàn thiện CV trước." : "Your CV needs more detail first.") : d.error);
  }
  useEffect(() => { if (job && !started.current) { started.current = true; run({ job_id: job.id }); } }, [job]); // eslint-disable-line react-hooks/exhaustive-deps

  if (job) return (
    <div className="sheet grid gap-2">
      <p className="font-semibold">{job.title}, {job.company}</p>
      <p className="text-sm text-ink-soft" role="status">{busy ? d.generating : err}</p>
      {busy && <div className="h-1 overflow-hidden rounded-full bg-line"><div className="h-full w-1/3 animate-[slide_1.4s_ease-in-out_infinite] bg-brand" /></div>}
      {err && <button className="btn w-fit" onClick={() => run({ job_id: job.id })}>{d.generate}</button>}
    </div>
  );

  return (
    <form className="sheet grid gap-3" onSubmit={(e) => { e.preventDefault(); run({ company, title, jd }); }}>
      <h2 className="text-base">{d.pasteJd}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1"><span className="caption">{d.company}</span><input className="input" value={company} onChange={(e) => setCompany(e.target.value)} required /></label>
        <label className="grid gap-1"><span className="caption">{d.role}</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
      </div>
      <label className="grid gap-1"><span className="caption">JD</span><textarea className="input min-h-[180px]" value={jd} onChange={(e) => setJd(e.target.value)} required minLength={80} /></label>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={busy}>{busy ? d.generating : d.generate}</button>
        {err && <span className="text-sm text-bad">{err}</span>}
      </div>
    </form>
  );
}
