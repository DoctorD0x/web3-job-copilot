"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import FitMeter from "@/components/FitMeter";
import type { Lang } from "@/lib/i18n";
import type { PrefsT } from "@/lib/prefs";
import { titleFit, type RoleProfile } from "@/lib/relevance";
import { eligibility, openTo, ELIG_LABEL, type Elig } from "@/lib/eligibility";

export type JobT = { id: string; company: string; title: string; location: string | null; remote: boolean | null; url: string; salary: string | null; source: string; category: string; country: string | null; posted_at: string | null; scraped_at: string };
export type MatchT = { job_id: string; score: number; verdict: string | null; reasons: string[] | null; gaps: string[] | null; status: string };

const C = {
  vi: {
    title: "Việc làm", all: "Tất cả", web3: "Web3", traditional: "Truyền thống", scoredTab: "Đã chấm điểm", saved: "Đã lưu", applied: "Đã nộp", hidden: "Đã ẩn",
    save: "Lưu", unsave: "Bỏ lưu", markApplied: "Đã nộp", unhide: "Hiện lại", hide: "Ẩn", why: "Vì sao", score1: "Chấm điểm AI", scoring1: "Đang chấm...",
    search: "Tìm theo vị trí hoặc công ty", region: "Khu vực", anyRegion: "Mọi khu vực", sort: "Sắp xếp", fit: "Hợp với bạn nhất", newest: "Mới nhất", best: "Điểm AI cao nhất", roleMatch: "Đúng vị trí bạn tìm", quick: "Tìm nhanh:", noRoles: "Thêm vị trí muốn ứng tuyển trong CV để web xếp job hợp với bạn lên đầu.", details: "Xem mô tả", close: "Đóng", loadingDesc: "Đang tải mô tả...", noDesc: "Trang này không có mô tả. Bấm Xem job để mở trang gốc.",
    settings: "Bạn đang tìm gì", tracks: "Loại job", markets: "Thị trường", auth: "Quyền làm việc tại Canada", keywords: "Từ khoá vị trí (cách nhau bằng dấu phẩy)",
    mk: { CA: "Canada", US: "Mỹ", EU: "Châu Âu", VN: "Việt Nam", APAC: "Châu Á Thái Bình Dương", REMOTE: "Remote toàn cầu" },
    forMe: "Chỉ job mình apply được", aiSum: "AI tóm tắt", autoScoring: "Đang tự chấm 16 job hợp nhất với CV của bạn (khoảng 30 giây)...",
    au: { citizen_pr: "Công dân hoặc thường trú nhân", open_permit: "Có giấy phép lao động mở", needs_sponsorship: "Cần bảo lãnh hoặc giấy phép", unknown: "Chưa rõ" },
    minScore: "Điểm tối thiểu", count: (n: number, t: number) => `${n.toLocaleString("vi-VN")} / ${t.toLocaleString("vi-VN")} job`,
    updated: (s: string) => `Cập nhật ${s}`, more: "Xem thêm", scoreBest: "AI chấm 16 job hợp nhất", scoringBest: "Đang chấm 16 job (khoảng 30 giây)...",
    scored: (n: number) => `Đã chấm ${n} job hợp nhất với vị trí bạn tìm. Đang hiện theo điểm cao nhất.`, none: "Không còn job mới khớp vị trí bạn tìm. Thử thêm từ khoá trong mục Bạn đang tìm gì, hoặc chấm từng job bằng nút Chấm điểm AI.",
    cvFirst: "CV mới hoàn thiện dưới 30%. Vào CV & Portfolio làm CV trước, rồi AI mới chấm điểm được.",
    loading: "Đang tải job mới từ Moledao, trang tuyển dụng các sàn và Remotive. Lần đầu mất khoảng 1 đến 2 phút, bạn cứ xem trang khác rồi quay lại.",
    loadFail: "Chưa tải được job", empty: "Không có job nào khớp bộ lọc.", noneYet: "Chưa có job nào trong hệ thống.",
    ago: (d: number) => (d === 0 ? "hôm nay" : `${d} ngày trước`),
  },
  en: {
    title: "Jobs", all: "All", web3: "Web3", traditional: "Traditional", scoredTab: "Scored", saved: "Saved", applied: "Applied", hidden: "Hidden",
    save: "Save", unsave: "Unsave", markApplied: "Applied", unhide: "Unhide", hide: "Hide", why: "Why", score1: "AI score", scoring1: "Scoring...",
    search: "Search role or company", region: "Region", anyRegion: "All regions", sort: "Sort", fit: "Best fit for you", newest: "Newest", best: "Highest AI score", roleMatch: "Matches your target role", quick: "Quick search:", noRoles: "Add target roles to your CV so the best-fit jobs come first.", details: "Description", close: "Close", loadingDesc: "Loading description...", noDesc: "No description here. Click Open job to see the original page.",
    settings: "What you're looking for", tracks: "Job type", markets: "Markets", auth: "Work authorization in Canada", keywords: "Role keywords (comma separated)",
    mk: { CA: "Canada", US: "United States", EU: "Europe", VN: "Vietnam", APAC: "Asia Pacific", REMOTE: "Remote worldwide" },
    forMe: "Only jobs I can apply to", aiSum: "AI summary", autoScoring: "Scoring the 16 jobs that best fit your CV (about 30 seconds)...",
    au: { citizen_pr: "Citizen or permanent resident", open_permit: "Open work permit", needs_sponsorship: "Needs sponsorship or a permit", unknown: "Not sure" },
    minScore: "Minimum score", count: (n: number, t: number) => `${n.toLocaleString("en")} / ${t.toLocaleString("en")} jobs`,
    updated: (s: string) => `Updated ${s}`, more: "Show more", scoreBest: "AI-score the 16 best fits", scoringBest: "Scoring 16 jobs (about 30 seconds)...",
    scored: (n: number) => `Scored the ${n} jobs closest to your target roles. Sorted by score.`, none: "No new jobs match your target roles. Add keywords under What you're looking for, or score single jobs with AI score.",
    cvFirst: "Your CV is under 30% complete. Build it in CV & Portfolio first, then the AI can score jobs.",
    loading: "Loading fresh jobs from Moledao, exchange career pages and Remotive. The first time takes 1 to 2 minutes; feel free to browse and come back.",
    loadFail: "Couldn't load jobs", empty: "No jobs match your filters.", noneYet: "No jobs in the system yet.",
    ago: (d: number) => (d === 0 ? "today" : `${d}d ago`),
  },
};

const ELIG_ORDER: Elig[] = ["WW", "CA", "US", "EU", "VN", "APAC", "ONSITE"];
const ELIG_TONE: Record<Elig, string> = { WW: "bg-good/10 text-good", CA: "bg-paper text-ink-soft", US: "bg-paper text-ink-soft", EU: "bg-paper text-ink-soft", VN: "bg-paper text-ink-soft", APAC: "bg-paper text-ink-soft", ONSITE: "bg-paper text-ink-mute" };
const days = (iso: string | null) => (iso ? Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 864e5)) : null);
const PAGE = 40;

export default function JobsClient({ lang, d, prefs: p0, cvPct, jobs, matches, lastScan, profile, chips, summaries, initialQ = "" }: {
  lang: Lang; d: Record<string, string>; prefs: PrefsT; cvPct: number; jobs: JobT[]; matches: MatchT[]; lastScan: string | null; profile: RoleProfile; chips: string[]; summaries: Record<string, string>; initialQ?: string;
}) {
  const c = C[lang];
  const router = useRouter();
  const [m, setM] = useState<Record<string, MatchT>>(() => Object.fromEntries(matches.map((x) => [x.job_id, x])));
  useEffect(() => { setM(Object.fromEntries(matches.map((x) => [x.job_id, x]))); }, [matches]);
  const [q, setQ] = useState(initialQ);
  const [track, setTrack] = useState<"all" | "web3" | "traditional">("all");
  const [view, setView] = useState<"all" | "scored" | "saved" | "applied" | "hidden">("all");
  const [region, setRegion] = useState("");
  const [forMe, setForMe] = useState(!!p0.onboarded);
  const [sums, setSums] = useState(summaries);
  const eligOf = useMemo(() => Object.fromEntries(jobs.map((j) => [j.id, eligibility(j)])), [jobs]) as Record<string, Elig>;
  const [sort, setSort] = useState<"fit" | "newest" | "best">(profile.phrases.length ? "fit" : "newest");
  const fitOf = useMemo(() => Object.fromEntries(jobs.map((j) => [j.id, titleFit(j.title, profile)])), [jobs, profile]);
  const [panel, setPanel] = useState<JobT | null>(null);
  const [min, setMin] = useState(0);
  const [shown, setShown] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const [one, setOne] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const stale = !lastScan || Date.now() - new Date(lastScan).getTime() > 24 * 36e5;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Always ask: the server scans only when jobs are stale or a new source has no jobs yet.
    let off = false;
    (async () => {
      const r = await fetch("/api/jobs/refresh", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (off) return;
      setLoading(false);
      if (!r.ok) { if (stale) setNote({ ok: false, text: `${c.loadFail} (${j.error || r.status})` }); return; }
      if (!j.fresh) router.refresh();
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => setShown(PAGE), [q, track, view, region, sort, min, forMe]);
  // First visit with a usable CV and nothing scored yet: score the best 16 without waiting for a click.
  const auto = useRef(false);
  useEffect(() => {
    if (auto.current || loading || cvPct < 30 || jobs.length === 0) return;
    if (matches.some((x) => x.score >= 0)) return;
    auto.current = true;
    setNote({ ok: true, text: c.autoScoring });
    scoreBest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, jobs.length]);

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const out = jobs.filter((j) => {
      const x = m[j.id];
      const st = x?.status || "new";
      if (view === "hidden") { if (st !== "hidden") return false; }
      else if (st === "hidden") return false;
      if (view === "scored" && !(x && x.score >= 0)) return false;
      if (view === "saved" && st !== "saved") return false;
      if (view === "applied" && !["applied", "interview", "offer", "rejected"].includes(st)) return false;
      if (track !== "all" && j.category !== track) return false;
      if (region && eligOf[j.id] !== region) return false;
      if (forMe && !openTo(eligOf[j.id], p0.markets)) return false;
      if (min > 0 && !(x && x.score >= min)) return false;
      if (words.length) { const t = `${j.title} ${j.company}`.toLowerCase(); if (!words.every((w) => t.includes(w))) return false; }
      return true;
    });
    if (sort === "best") out.sort((a, b) => (m[b.id]?.score ?? -1) - (m[a.id]?.score ?? -1));
    if (sort === "fit") {
      // AI score when we have one, title fit otherwise; ties go to the newer post (already in order).
      const key = (j: JobT) => { const sc = m[j.id]?.score ?? -1; return sc >= 0 ? sc : fitOf[j.id] * 0.8; };
      out.sort((a, b) => key(b) - key(a));
    }
    return out;
  }, [jobs, m, q, track, view, region, sort, min, fitOf, forMe, eligOf, p0.markets]);

  async function scoreBest() {
    setBusy(true); setNote(null);
    const r = await fetch("/api/jobs/score", { method: "POST", body: "{}" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setNote({ ok: false, text: j.error === "cv_incomplete" ? c.cvFirst : j.error === "limit" ? (lang === "vi" ? "Bạn đã dùng hết lượt chấm điểm miễn phí của tháng này." : "You've used this month's free scoring.") : `${d.error} (${j.error || r.status})` });
    const res = (j.results || []) as MatchT[];
    if (res.length) {
      setM((mm) => { const n = { ...mm }; for (const x of res) n[x.job_id] = { ...x, status: mm[x.job_id]?.status || "new" }; return n; });
      setView("scored"); setSort("best"); setOpen((o) => ({ ...o, ...Object.fromEntries(res.slice(0, 3).map((x) => [x.job_id, true])) }));
    }
    setNote({ ok: true, text: res.length ? c.scored(res.length) : c.none });
  }
  async function scoreOne(id: string) {
    if (cvPct < 30) return setNote({ ok: false, text: c.cvFirst });
    setOne((o) => ({ ...o, [id]: true })); setNote(null);
    const r = await fetch("/api/jobs/score", { method: "POST", body: JSON.stringify({ job_ids: [id] }) });
    const j = await r.json().catch(() => ({}));
    setOne((o) => ({ ...o, [id]: false }));
    if (!r.ok) return setNote({ ok: false, text: j.error === "cv_incomplete" ? c.cvFirst : `${d.error} (${j.error || r.status})` });
    const res = (j.results || [])[0];
    if (res) { setM((mm) => ({ ...mm, [id]: { status: mm[id]?.status || "new", ...res } })); setOpen((o) => ({ ...o, [id]: true })); }
  }
  async function setStatus(id: string, status: string) {
    setM((mm) => ({ ...mm, [id]: { job_id: id, score: mm[id]?.score ?? -1, verdict: mm[id]?.verdict ?? null, reasons: mm[id]?.reasons ?? null, gaps: mm[id]?.gaps ?? null, status } }));
    await fetch("/api/jobs/status", { method: "POST", body: JSON.stringify({ job_id: id, status }) });
  }

  const upd = lastScan ? c.updated(new Date(lastScan).toLocaleString(lang === "vi" ? "vi-VN" : "en-CA", { dateStyle: "short", timeStyle: "short" })) : "";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>{c.title}</h1>
          <p className="mt-1 text-sm text-ink-soft">{c.count(list.length, jobs.length)}{upd && ` · ${upd}`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => setShowPrefs((s) => !s)} aria-expanded={showPrefs}>{c.settings}</button>
          <button className="btn-primary" onClick={scoreBest} disabled={busy}>{busy ? c.scoringBest : c.scoreBest}</button>
        </div>
      </div>
      {loading && (
        <div className="sheet flex items-center gap-3 bg-brand-wash text-sm" role="status">
          <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden />{c.loading}
        </div>
      )}
      {note && <p className={`text-sm ${note.ok ? "text-good" : "text-bad"}`} role="status">{note.text}</p>}
      {showPrefs && <PrefsPanel c={c} d={d} initial={p0} onSaved={() => setShowPrefs(false)} />}

      <div className="sheet grid grid-cols-[minmax(0,1fr)] gap-3 p-3">
        <div className="flex flex-wrap gap-2">
          <label className="relative w-full min-w-0 sm:min-w-[220px] sm:flex-1">
            <span className="sr-only">{c.search}</span>
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input className="input pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.search} type="search" />
          </label>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto"><select className="input sm:w-auto" value={region} onChange={(e) => setRegion(e.target.value)} aria-label={c.region}>
            <option value="">{c.anyRegion}</option>
            {ELIG_ORDER.map((k) => <option key={k} value={k}>{ELIG_LABEL[lang][k]}</option>)}
          </select>
          <select className="input sm:w-auto" value={sort} onChange={(e) => setSort(e.target.value as "fit" | "newest" | "best")} aria-label={c.sort}>
            <option value="fit">{c.fit}</option><option value="newest">{c.newest}</option><option value="best">{c.best}</option>
          </select></div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          {chips.length ? <>
            <span className="text-ink-mute">{c.quick}</span>
            {chips.map((ch) => (
              <button key={ch} onClick={() => setQ(q === ch ? "" : ch)} aria-pressed={q === ch}
                className={`rounded-full border px-2.5 py-0.5 ${q === ch ? "border-brand bg-brand-wash text-brand-deep" : "border-line bg-panel text-ink-soft hover:text-ink"}`}>{ch}</button>
            ))}
          </> : <span className="text-ink-mute">{c.noRoles} <Link href="/profile" className="text-brand hover:underline">CV &amp; Portfolio</Link></span>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Seg value={view} onChange={setView} items={[["all", c.all], ["scored", c.scoredTab], ["saved", c.saved], ["applied", c.applied], ["hidden", c.hidden]]} />
          <Seg value={track} onChange={setTrack} items={[["all", c.all], ["web3", c.web3], ["traditional", c.traditional]]} />
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" className="h-4 w-4 accent-[#2B4DD8]" checked={forMe} onChange={(e) => setForMe(e.target.checked)} />{c.forMe}
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            {c.minScore}
            <input type="range" min={0} max={90} step={10} value={min} onChange={(e) => setMin(+e.target.value)} className="accent-[#2B4DD8]" />
            <span className="num w-6 font-semibold text-ink">{min}</span>
          </label>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="sheet text-center text-ink-soft">{jobs.length ? c.empty : loading ? c.loading : c.noneYet}</div>
      ) : (
        <ul className="grid gap-2">
          {list.slice(0, shown).map((j) => {
            const x = m[j.id];
            const st = x?.status || "new";
            const has = !!x && x.score >= 0;
            const where = [j.location, j.remote && !/remote/i.test(j.location || "") ? "Remote" : null].filter(Boolean).join(", ");
            const age = days(j.posted_at);
            return (
              <li key={j.id} className="sheet grid grid-cols-[minmax(0,1fr)] gap-3 p-4">
                <div className="flex gap-3">
                  <div aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-sm font-bold ${j.category === "web3" ? "bg-brand-wash text-brand-deep" : "bg-paper text-ink-soft"}`}>{j.company.slice(0, 2).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <button onClick={() => setPanel(j)} className="block text-left text-[16px] font-semibold leading-snug text-ink hover:text-brand">{j.title}</button>
                    <p className="mt-0.5 text-sm text-ink-soft">{j.company}{where ? ` · ${where}` : ""}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className={`tag ${ELIG_TONE[eligOf[j.id]]}`}>{ELIG_LABEL[lang][eligOf[j.id]]}</span>
                      <span className={`tag ${j.category === "web3" ? "bg-brand-wash text-brand-deep" : ""}`}>{j.category === "web3" ? c.web3 : c.traditional}</span>
                      {!has && fitOf[j.id] >= 55 && <span className="tag bg-good/10 text-good">{c.roleMatch}</span>}
                      {j.salary && <span className="tag">{j.salary}</span>}
                      <span className="text-ink-mute">{j.source}{age != null ? ` · ${c.ago(age)}` : ""}</span>
                    </div>
                    {sums[j.id] && <p className="mt-2 line-clamp-2 text-sm text-ink-soft"><span aria-hidden className="mr-1 text-brand">✦</span>{sums[j.id]}</p>}
                  </div>
                  <div className="shrink-0">
                    {has ? (
                      <button onClick={() => setOpen((o) => ({ ...o, [j.id]: !o[j.id] }))} aria-expanded={!!open[j.id]} aria-label={c.why}><FitMeter score={x!.score} /></button>
                    ) : (
                      <button className="btn text-sm" onClick={() => scoreOne(j.id)} disabled={!!one[j.id]}>
                        {one[j.id] && <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden />}
                        {one[j.id] ? c.scoring1 : c.score1}
                      </button>
                    )}
                  </div>
                </div>
                {has && open[j.id] && (
                  <div className="grid gap-2 rounded-lg bg-paper p-3 text-sm">
                    {x!.verdict && <p className="font-medium">{x!.verdict}</p>}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {!!x!.reasons?.length && <ul className="grid gap-1">{x!.reasons.map((r, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-good" />{r}</li>)}</ul>}
                      {!!x!.gaps?.length && <ul className="grid gap-1 text-warn">{x!.gaps.map((r, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />{r}</li>)}</ul>}
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
                  <Link href={`/apply?job=${encodeURIComponent(j.id)}`} className="btn-primary py-1.5">{d.writeCv}</Link>
                  <button className="btn py-1.5" onClick={() => setPanel(j)}>{c.details}</button>
                  <a href={j.url} target="_blank" rel="noreferrer" className="btn py-1.5">{d.openJob}</a>
                  <span className="flex-1" />
                  {st === "saved" ? <button className="text-ink-soft hover:text-ink" onClick={() => setStatus(j.id, "new")}>{c.unsave}</button>
                    : st === "new" && <button className="text-ink-soft hover:text-ink" onClick={() => setStatus(j.id, "saved")}>{c.save}</button>}
                  {["new", "saved"].includes(st) && <button className="text-ink-soft hover:text-ink" onClick={() => setStatus(j.id, "applied")}>{c.markApplied}</button>}
                  {st === "hidden" ? <button className="text-ink-soft hover:text-ink" onClick={() => setStatus(j.id, "new")}>{c.unhide}</button>
                    : ["new", "saved"].includes(st) && <button className="text-ink-soft hover:text-ink" onClick={() => setStatus(j.id, "hidden")}>{c.hide}</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > shown && <button className="btn justify-self-center" onClick={() => setShown((n) => n + PAGE)}>{c.more} ({list.length - shown})</button>}
      {panel && <JobPanel job={panel} c={c} d={d} lang={lang} elig={eligOf[panel.id]} match={m[panel.id]} onClose={() => setPanel(null)} onScore={() => scoreOne(panel.id)} scoring={!!one[panel.id]} onSummary={(t) => setSums((x) => ({ ...x, [panel.id]: t }))} />}
    </div>
  );
}

function JobPanel({ job, c, d, lang, elig, match, onClose, onScore, scoring, onSummary }: { job: JobT; c: (typeof C)["vi"]; d: Record<string, string>; lang: Lang; elig: Elig; match?: MatchT; onClose: () => void; onScore: () => void; scoring: boolean; onSummary: (t: string) => void }) {
  const [desc, setDesc] = useState<string | null | undefined>(undefined);
  const [sum, setSum] = useState<string | null>(null);
  useEffect(() => {
    setDesc(undefined);
    setSum(null);
    fetch(`/api/jobs/detail?id=${encodeURIComponent(job.id)}`).then((r) => r.json()).then((j) => { setDesc(j.description ?? null); if (j.summary) { setSum(j.summary); onSummary(j.summary); } }).catch(() => setDesc(null));
  }, [job.id]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const has = !!match && match.score >= 0;
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/30" onClick={onClose} role="dialog" aria-modal="true" aria-label={job.title}>
      <aside className="flex h-full w-full max-w-xl flex-col bg-panel shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3 border-b border-line p-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-snug">{job.title}</h2>
            <p className="mt-0.5 text-sm text-ink-soft">{job.company}{job.location ? ` · ${job.location}` : ""}{job.salary ? ` · ${job.salary}` : ""}</p>
          </div>
          <button className="btn px-2.5" onClick={onClose} aria-label={c.close}>✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {has && (
            <div className="mb-4 grid gap-2 rounded-lg bg-paper p-3 text-sm">
              <FitMeter score={match!.score} />
              {match!.verdict && <p className="font-medium">{match!.verdict}</p>}
              {!!match!.reasons?.length && <ul className="grid gap-1">{match!.reasons.map((r, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-good" />{r}</li>)}</ul>}
              {!!match!.gaps?.length && <ul className="grid gap-1 text-warn">{match!.gaps.map((r, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />{r}</li>)}</ul>}
            </div>
          )}
          <p className="mb-3"><span className={`tag ${ELIG_TONE[elig]}`}>{ELIG_LABEL[lang][elig]}</span></p>
          {sum && <div className="mb-4 rounded-lg border border-brand/20 bg-brand-wash p-3 text-sm"><p className="caption mb-1 text-brand-deep">✦ {c.aiSum}</p><p>{sum}</p></div>}
          {desc === undefined ? <p className="text-sm text-ink-mute">{c.loadingDesc}</p>
            : desc ? <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{desc}</div>
            : <p className="text-sm text-ink-mute">{c.noDesc}</p>}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line p-4">
          <Link href={`/apply?job=${encodeURIComponent(job.id)}`} className="btn-primary">{d.writeCv}</Link>
          {!has && <button className="btn" onClick={onScore} disabled={scoring}>{scoring ? c.scoring1 : c.score1}</button>}
          <a href={job.url} target="_blank" rel="noreferrer" className="btn">{d.openJob}</a>
        </div>
      </aside>
    </div>
  );
}

function Seg<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="flex w-full min-w-0 gap-1 overflow-x-auto sm:w-auto rounded-lg border border-line bg-panel p-0.5 text-sm">
      {items.map(([k, label]) => (
        <button key={k} onClick={() => onChange(k)} aria-pressed={value === k} className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1 ${value === k ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}>{label}</button>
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
        {(["CA", "US", "EU", "VN", "APAC", "REMOTE"] as const).map((m) => (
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
