"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import FitMeter from "@/components/FitMeter";
import type { Lang } from "@/lib/i18n";
import type { PrefsT } from "@/lib/prefs";

export type Match = {
  job_id: string; score: number; verdict: string | null; reasons: string[]; gaps: string[]; status: string; created_at: string;
  jobs: { company: string; title: string; location: string | null; remote: boolean | null; url: string; salary: string | null; source: string; category: string; country: string | null; posted_at: string | null } | null;
};

const C = {
  vi: {
    all: "Tất cả", web3: "Web3", traditional: "Truyền thống", inbox: "Mới", saved: "Đã lưu", applied: "Đã nộp", hidden: "Đã ẩn",
    save: "Lưu", unsave: "Bỏ lưu", markApplied: "Đánh dấu đã nộp", unhide: "Hiện lại",
    settings: "Bạn đang tìm gì", tracks: "Loại job", markets: "Thị trường", auth: "Quyền làm việc tại Canada", keywords: "Từ khoá vị trí (cách nhau bằng dấu phẩy)",
    mk: { CA: "Canada", VN: "Việt Nam", APAC: "Châu Á Thái Bình Dương", REMOTE: "Remote toàn cầu" },
    au: { citizen_pr: "Công dân hoặc thường trú nhân", open_permit: "Có giấy phép lao động mở", needs_sponsorship: "Cần bảo lãnh hoặc giấy phép", unknown: "Chưa rõ" },
    minScore: "Điểm tối thiểu", count: (n: number) => `${n} job`, scored: (n: number) => `Đã chấm thêm ${n} job.`, none: "Không còn job mới khớp bộ lọc. Bot quét lại mỗi sáng.",
    cvFirst: "CV còn thiếu quá nhiều. Hoàn thiện CV trước khi chấm điểm.",
  },
  en: {
    all: "All", web3: "Web3", traditional: "Traditional", inbox: "New", saved: "Saved", applied: "Applied", hidden: "Hidden",
    save: "Save", unsave: "Unsave", markApplied: "Mark applied", unhide: "Unhide",
    settings: "What you're looking for", tracks: "Job type", markets: "Markets", auth: "Work authorization in Canada", keywords: "Role keywords (comma separated)",
    mk: { CA: "Canada", VN: "Vietnam", APAC: "Asia Pacific", REMOTE: "Remote worldwide" },
    au: { citizen_pr: "Citizen or permanent resident", open_permit: "Open work permit", needs_sponsorship: "Needs sponsorship or a permit", unknown: "Not sure" },
    minScore: "Minimum score", count: (n: number) => `${n} jobs`, scored: (n: number) => `Scored ${n} more jobs.`, none: "No new jobs match your filters. The scanner runs every morning.",
    cvFirst: "Your CV is missing too much. Finish it before scoring jobs.",
  },
};

const flag = (c: string | null) => (c === "CA" ? "Canada" : c === "VN" ? "Vietnam" : c === "HK" ? "Hong Kong" : c === "SG" ? "Singapore" : null);
function ago(iso: string | null, lang: Lang) {
  if (!iso) return "";
  const d = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 864e5));
  return lang === "vi" ? (d === 0 ? "hôm nay" : `${d} ngày trước`) : d === 0 ? "today" : `${d}d ago`;
}

export default function JobsClient({ lang, d, prefs: p0, initial }: { lang: Lang; d: Record<string, string>; prefs: PrefsT; initial: Match[] }) {
  const c = C[lang];
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [track, setTrack] = useState<"all" | "web3" | "traditional">("all");
  const [view, setView] = useState<"inbox" | "saved" | "applied" | "hidden">("inbox");
  const [min, setMin] = useState(40);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [showPrefs, setShowPrefs] = useState(initial.length === 0);

  const list = useMemo(() => rows.filter((r) => {
    if (!r.jobs) return false;
    if (track !== "all" && r.jobs.category !== track) return false;
    if (view === "inbox") return (r.status === "new") && r.score >= min;
    if (view === "applied") return ["applied", "interview", "offer", "rejected"].includes(r.status);
    return r.status === view;
  }), [rows, track, view, min]);

  async function scoreMore() {
    setBusy(true); setNote("");
    const r = await fetch("/api/jobs/score", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setNote(j.error === "cv_incomplete" ? c.cvFirst : d.error); return; }
    setNote(j.scored ? c.scored(j.scored) : c.none);
    if (j.scored) router.refresh();
  }
  async function setStatus(id: string, status: string) {
    setRows((rs) => rs.map((r) => (r.job_id === id ? { ...r, status } : r)));
    await fetch("/api/jobs/status", { method: "POST", body: JSON.stringify({ job_id: id, status }) });
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>{d.navJobs}</h1>
          <p className="mt-1 text-ink-soft">{c.count(list.length)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => setShowPrefs((s) => !s)} aria-expanded={showPrefs}>{c.settings}</button>
          <button className="btn-primary" onClick={scoreMore} disabled={busy}>{busy ? d.scanning : d.scanNow}</button>
        </div>
      </div>
      {note && <p className="text-sm text-ink-soft" role="status">{note}</p>}
      {showPrefs && <PrefsPanel c={c} d={d} initial={p0} onSaved={() => setShowPrefs(false)} />}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line pb-3">
        <Seg value={view} onChange={setView} items={[["inbox", c.inbox], ["saved", c.saved], ["applied", c.applied], ["hidden", c.hidden]]} />
        <Seg value={track} onChange={setTrack} items={[["all", c.all], ["web3", c.web3], ["traditional", c.traditional]]} />
        {view === "inbox" && (
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            {c.minScore}
            <input type="range" min={0} max={90} step={10} value={min} onChange={(e) => setMin(+e.target.value)} className="accent-[#2B4DD8]" />
            <span className="num w-6 font-semibold text-ink">{min}</span>
          </label>
        )}
      </div>

      {list.length === 0 ? (
        <div className="sheet text-center text-ink-soft">{d.noJobs}</div>
      ) : (
        <ul className="grid gap-3">
          {list.map((r) => {
            const j = r.jobs!;
            const where = [j.location || flag(j.country), j.remote ? "Remote" : null].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
            return (
              <li key={r.job_id} className="sheet grid gap-4 md:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`tag ${j.category === "web3" ? "bg-brand-wash text-brand-deep" : ""}`}>{j.category === "web3" ? c.web3 : c.traditional}</span>
                    {j.country === "CA" && <span className="tag">Canada</span>}
                    <span className="text-xs text-ink-mute">{j.source} {ago(j.posted_at, lang) && `, ${ago(j.posted_at, lang)}`}</span>
                  </div>
                  <h2 className="mt-1.5 text-lg leading-snug">{j.title}</h2>
                  <p className="text-sm text-ink-soft">{j.company}{where.length ? `, ${where.join(", ")}` : ""}{j.salary ? ` | ${j.salary}` : ""}</p>
                  {r.verdict && <p className="mt-3 text-[15px] font-medium">{r.verdict}</p>}
                  <div className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
                    {r.reasons?.length > 0 && <ul className="grid gap-1">{r.reasons.map((x, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-good" />{x}</li>)}</ul>}
                    {r.gaps?.length > 0 && <ul className="grid gap-1 text-warn">{r.gaps.map((x, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />{x}</li>)}</ul>}
                  </div>
                </div>
                <div className="flex flex-row items-start justify-between gap-3 md:flex-col md:items-end">
                  <FitMeter score={r.score} />
                  <div className="flex flex-wrap justify-end gap-2">
                    <Link href={`/apply?job=${encodeURIComponent(r.job_id)}`} className="btn-primary">{d.writeCv}</Link>
                    <a href={j.url} target="_blank" rel="noreferrer" className="btn">{d.openJob}</a>
                  </div>
                  <div className="flex gap-3 text-sm text-ink-soft">
                    {r.status === "saved" ? <button className="hover:text-ink" onClick={() => setStatus(r.job_id, "new")}>{c.unsave}</button> : r.status === "new" && <button className="hover:text-ink" onClick={() => setStatus(r.job_id, "saved")}>{c.save}</button>}
                    {["new", "saved"].includes(r.status) && <button className="hover:text-ink" onClick={() => setStatus(r.job_id, "applied")}>{c.markApplied}</button>}
                    {r.status === "hidden" ? <button className="hover:text-ink" onClick={() => setStatus(r.job_id, "new")}>{c.unhide}</button> : ["new", "saved"].includes(r.status) && <button className="hover:text-ink" onClick={() => setStatus(r.job_id, "hidden")}>{d.hide}</button>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Seg<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="flex gap-1 rounded-lg border border-line bg-panel p-0.5 text-sm">
      {items.map(([k, label]) => (
        <button key={k} onClick={() => onChange(k)} aria-pressed={value === k} className={`rounded-md px-3 py-1 ${value === k ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}>{label}</button>
      ))}
    </div>
  );
}

function PrefsPanel({ c, d, initial, onSaved }: { c: (typeof C)["vi"]; d: Record<string, string>; initial: PrefsT; onSaved: () => void }) {
  const [p, setP] = useState(initial);
  const [kw, setKw] = useState(initial.keywords.join(", "));
  const [msg, setMsg] = useState("");
  const toggle = <K extends "tracks" | "markets">(k: K, v: PrefsT[K][number]) =>
    setP((x) => ({ ...x, [k]: (x[k] as string[]).includes(v) ? (x[k] as string[]).filter((y) => y !== v) : [...(x[k] as string[]), v] }));
  async function save() {
    const body = { ...p, keywords: kw.split(",").map((s) => s.trim()).filter(Boolean) };
    const r = await fetch("/api/jobs/prefs", { method: "POST", body: JSON.stringify(body) });
    setMsg(r.ok ? d.saved : d.error);
    if (r.ok) setTimeout(onSaved, 600);
  }
  const box = "flex items-center gap-2 text-sm";
  return (
    <section className="sheet grid gap-5 md:grid-cols-3" aria-label={c.settings}>
      <fieldset className="grid content-start gap-2">
        <legend className="caption mb-1">{c.tracks}</legend>
        {(["web3", "traditional"] as const).map((t) => (
          <label key={t} className={box}><input type="checkbox" className="h-4 w-4 accent-[#2B4DD8]" checked={p.tracks.includes(t)} onChange={() => toggle("tracks", t)} />{t === "web3" ? c.web3 : c.traditional}</label>
        ))}
      </fieldset>
      <fieldset className="grid content-start gap-2">
        <legend className="caption mb-1">{c.markets}</legend>
        {(["CA", "VN", "APAC", "REMOTE"] as const).map((m) => (
          <label key={m} className={box}><input type="checkbox" className="h-4 w-4 accent-[#2B4DD8]" checked={p.markets.includes(m)} onChange={() => toggle("markets", m)} />{c.mk[m]}</label>
        ))}
      </fieldset>
      <div className="grid content-start gap-3">
        <label className="grid gap-1"><span className="caption">{c.auth}</span>
          <select className="input" value={p.workAuthCA} onChange={(e) => setP({ ...p, workAuthCA: e.target.value as PrefsT["workAuthCA"] })}>
            {(Object.keys(c.au) as PrefsT["workAuthCA"][]).map((k) => <option key={k} value={k}>{c.au[k]}</option>)}
          </select>
        </label>
        <label className="grid gap-1"><span className="caption">{c.keywords}</span>
          <input className="input" value={kw} onChange={(e) => setKw(e.target.value)} placeholder="partnership marketing, community manager" />
        </label>
      </div>
      <div className="flex items-center gap-3 md:col-span-3">
        <button className="btn-primary" onClick={save}>{d.save}</button>
        {msg && <span className="text-sm text-ink-soft" role="status">{msg}</span>}
      </div>
    </section>
  );
}
