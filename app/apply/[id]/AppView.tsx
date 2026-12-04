"use client";
import { useState } from "react";
import Link from "next/link";
import CVView from "@/components/CVView";
import type { CVT } from "@/lib/cv";
import type { Analysis } from "@/lib/generate";
import type { Lang } from "@/lib/i18n";

type App = { id: string; company: string; title: string; status: string; interview_at: string | null; notes: string; cover_letter: string; analysis: Analysis; cv: CVT; url: string | null };

const C = {
  vi: { realJob: "Công việc thực tế", level: "Cấp bậc", must: "Yêu cầu bắt buộc", nice: "Điểm cộng", flags: "Cần chú ý", angle: "Câu chuyện nên kể", gapPlan: "Cách xử lý điểm thiếu", kw: "Từ khoá nên dùng",
    st: { strong: "Đáp ứng", partial: "Một phần", gap: "Thiếu" }, status: "Trạng thái", when: "Lịch phỏng vấn", notes: "Ghi chú", saveLetter: "Lưu thư", prep: "Luyện phỏng vấn", words: "từ",
    statuses: { draft: "Nháp", applied: "Đã nộp", interview: "Phỏng vấn", offer: "Có offer", rejected: "Trượt" }, back: "Tất cả hồ sơ", printHint: "Mẹo: chọn khổ A4, tắt header và footer khi lưu PDF." },
  en: { realJob: "The real job", level: "Level", must: "Must-haves", nice: "Nice to have", flags: "Watch out", angle: "Story to tell", gapPlan: "How to handle gaps", kw: "Keywords to mirror",
    st: { strong: "Strong", partial: "Partial", gap: "Gap" }, status: "Status", when: "Interview time", notes: "Notes", saveLetter: "Save letter", prep: "Practise interview", words: "words",
    statuses: { draft: "Draft", applied: "Applied", interview: "Interview", offer: "Offer", rejected: "Rejected" }, back: "All applications", printHint: "Tip: choose A4 and turn off headers and footers when saving as PDF." },
};
const tone = { strong: "text-good", partial: "text-brand", gap: "text-warn" } as const;

export default function AppView({ lang, d, app }: { lang: Lang; d: Record<string, string>; app: App }) {
  const c = C[lang];
  const [tab, setTab] = useState<"breakdown" | "cv" | "letter">("breakdown");
  const [letter, setLetter] = useState(app.cover_letter);
  const [status, setStatus] = useState(app.status);
  const [when, setWhen] = useState(app.interview_at ? toLocalInput(app.interview_at) : "");
  const [notes, setNotes] = useState(app.notes);
  const [msg, setMsg] = useState("");
  const a = app.analysis;

  async function patch(body: object) {
    const r = await fetch(`/api/apply/${app.id}`, { method: "PATCH", body: JSON.stringify(body) });
    setMsg(r.ok ? d.saved : d.error); setTimeout(() => setMsg(""), 1800);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(letter); setMsg(d.copied); } catch { setMsg(d.error); }
    setTimeout(() => setMsg(""), 1800);
  }

  return (
    <div className="grid gap-5">
      <div className="no-print">
        <Link href="/apply" className="text-sm text-ink-soft hover:text-ink">{c.back}</Link>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl">{app.title}</h1>
            <p className="text-ink-soft">{app.company}{app.url && <>, <a href={app.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{d.openJob}</a></>}</p>
          </div>
          <Link href={`/interview?app=${app.id}`} className="btn">{c.prep}</Link>
        </div>
      </div>

      <div className="no-print grid gap-3 rounded-card border border-line bg-panel p-4 sm:grid-cols-[auto_auto_1fr] sm:items-end">
        <label className="grid gap-1"><span className="caption">{c.status}</span>
          <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); patch({ status: e.target.value }); }}>
            {Object.entries(c.statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="grid gap-1"><span className="caption">{c.when}</span>
          <input type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} onBlur={() => patch({ interview_at: when ? new Date(when).toISOString() : null })} />
        </label>
        <label className="grid gap-1"><span className="caption">{c.notes}</span>
          <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => patch({ notes })} />
        </label>
      </div>

      <div className="no-print flex items-center justify-between gap-3 border-b border-line">
        <div className="flex gap-5 text-sm" role="tablist">
          {(["breakdown", "cv", "letter"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-2.5 font-medium ${tab === k ? "border-brand text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}>
              {k === "breakdown" ? d.breakdown : k === "cv" ? d.tailoredCv : d.coverLetter}
            </button>
          ))}
        </div>
        {msg && <span className="text-sm text-ink-soft" role="status">{msg}</span>}
      </div>

      {tab === "breakdown" && a && (
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="grid content-start gap-5">
            <section className="sheet grid gap-3">
              <p className="text-[15px] leading-relaxed">{a.summary}</p>
              <div><h3 className="caption mb-1">{c.realJob}</h3><p className="text-[15px] leading-relaxed">{a.realJob}</p></div>
              <div><h3 className="caption mb-1">{c.level}</h3><p className="text-[15px]">{a.level}</p></div>
            </section>
            <section className="sheet p-0">
              <h2 className="px-5 pt-4 text-base">{c.must}</h2>
              <ul className="divide-y divide-line">
                {a.mustHaves?.map((m, i) => (
                  <li key={i} className="grid gap-1 px-5 py-3 sm:grid-cols-[1fr_1.3fr_auto] sm:gap-4">
                    <span className="font-medium">{m.need}</span>
                    <span className="text-sm text-ink-soft">{m.proof}</span>
                    <span className={`text-sm font-semibold ${tone[m.status]}`}>{c.st[m.status]}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <div className="grid content-start gap-5">
            <section className="sheet border-brand/30 bg-brand-wash"><h3 className="caption mb-1 text-brand-deep">{c.angle}</h3><p className="text-[15px] leading-relaxed">{a.angle}</p></section>
            {a.redFlags?.length > 0 && <List title={c.flags} items={a.redFlags} cls="text-bad" />}
            {a.gapPlan?.length > 0 && <List title={c.gapPlan} items={a.gapPlan} />}
            {a.niceToHaves?.length > 0 && <List title={c.nice} items={a.niceToHaves} />}
            {a.keywords?.length > 0 && <section className="sheet"><h3 className="caption mb-2">{c.kw}</h3><div className="flex flex-wrap gap-1.5">{a.keywords.map((k) => <span key={k} className="tag">{k}</span>)}</div></section>}
          </div>
        </div>
      )}

      {tab === "cv" && (
        <div className="grid gap-3">
          <div className="no-print flex flex-wrap items-center gap-3">
            <button className="btn-primary" onClick={() => window.print()}>{d.printPdf}</button>
            <span className="text-sm text-ink-mute">{c.printHint}</span>
          </div>
          <div className="sheet mx-auto w-full max-w-[210mm] print:border-0 print:p-0"><CVView cv={app.cv} /></div>
        </div>
      )}

      {tab === "letter" && (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-primary" onClick={() => patch({ cover_letter: letter })}>{c.saveLetter}</button>
            <button className="btn" onClick={copy}>{d.copy}</button>
            <span className="num ml-auto text-sm text-ink-mute">{letter.trim().split(/\s+/).filter(Boolean).length} {c.words}</span>
          </div>
          <textarea className="input min-h-[60vh] font-[inherit] text-[15px] leading-relaxed" value={letter} onChange={(e) => setLetter(e.target.value)} aria-label={d.coverLetter} />
        </div>
      )}
    </div>
  );
}

function List({ title, items, cls = "" }: { title: string; items: string[]; cls?: string }) {
  return <section className="sheet"><h3 className="caption mb-2">{title}</h3><ul className={`grid gap-1.5 text-sm ${cls}`}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></section>;
}
function toLocalInput(iso: string) {
  const dt = new Date(iso); const off = dt.getTimezoneOffset();
  return new Date(dt.getTime() - off * 60000).toISOString().slice(0, 16);
}
