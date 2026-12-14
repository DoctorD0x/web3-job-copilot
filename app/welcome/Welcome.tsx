"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import type { PrefsT } from "@/lib/prefs";

const C = {
  vi: {
    step: (a: number) => `Bước ${a}/3`,
    s1: "Cho AI biết kinh nghiệm của bạn", s1sub: "Tải CV cũ lên là nhanh nhất: AI đọc và điền sẵn mọi thứ, khoảng 30 giây.",
    upload: "Tải CV lên (PDF, Word, .txt)", reading: "AI đang đọc CV của bạn...", noCv: "Chưa có CV? Trả lời 13 câu hỏi", done: (p: number) => `CV đã hoàn thiện ${p}%.`,
    s2: "Bạn đang tìm việc gì?", s2sub: "Web dùng phần này để xếp job hợp nhất lên đầu và chỉ hiện job bạn apply được.",
    roles: "Vị trí muốn ứng tuyển", rolesHint: "Cách nhau bằng dấu phẩy. Ví dụ: Business Development, Account Manager, Marketing Manager",
    tracks: "Loại job", web3: "Web3, crypto", trad: "Ngành truyền thống",
    markets: "Bạn apply được ở đâu?", marketsHint: "Chọn nơi bạn đang sống hoặc có quyền làm việc. Job remote toàn cầu luôn hiện.",
    mk: { CA: "Canada", US: "Mỹ", EU: "Châu Âu", VN: "Việt Nam", APAC: "Châu Á Thái Bình Dương", REMOTE: "Remote toàn cầu" } as Record<string, string>,
    auth: "Quyền làm việc tại Canada",
    au: { citizen_pr: "Công dân hoặc thường trú nhân", open_permit: "Giấy phép lao động mở", needs_sponsorship: "Cần bảo lãnh", unknown: "Chưa rõ" } as Record<string, string>,
    s3: "Xong! AI đang tìm job cho bạn", s3sub: "Web sẽ chấm 16 job hợp nhất với CV của bạn. Mỗi job có lý do phù hợp, điểm còn thiếu và nút viết CV riêng.",
    next: "Tiếp", back: "Quay lại", skip: "Bỏ qua bước này", go: "Xem job cho tôi", saving: "Đang lưu...",
    needRole: "Nhập ít nhất một vị trí.", needMarket: "Chọn ít nhất một nơi.",
    errs: { unsupported: "File này chưa đọc được. Dùng PDF, .docx hoặc .txt.", too_big: "File lớn hơn 8 MB.", empty_file: "File gần như trống." } as Record<string, string>,
  },
  en: {
    step: (a: number) => `Step ${a}/3`,
    s1: "Tell the AI about your experience", s1sub: "Uploading your old CV is fastest: the AI reads it and fills everything in, about 30 seconds.",
    upload: "Upload CV (PDF, Word, .txt)", reading: "Reading your CV...", noCv: "No CV? Answer 13 questions", done: (p: number) => `Your CV is ${p}% complete.`,
    s2: "What are you looking for?", s2sub: "Used to rank the best-fit jobs first and to show only jobs you can apply to.",
    roles: "Target roles", rolesHint: "Comma separated. For example: Business Development, Account Manager, Marketing Manager",
    tracks: "Job types", web3: "Web3, crypto", trad: "Traditional industries",
    markets: "Where can you work?", marketsHint: "Where you live or have work rights. Worldwide remote jobs always show.",
    mk: { CA: "Canada", US: "United States", EU: "Europe", VN: "Vietnam", APAC: "Asia Pacific", REMOTE: "Remote worldwide" } as Record<string, string>,
    auth: "Work authorization in Canada",
    au: { citizen_pr: "Citizen or permanent resident", open_permit: "Open work permit", needs_sponsorship: "Needs sponsorship", unknown: "Not sure" } as Record<string, string>,
    s3: "Done! The AI is finding jobs for you", s3sub: "It will score the 16 jobs that best fit your CV, each with reasons, gaps and a button to write a tailored CV.",
    next: "Next", back: "Back", skip: "Skip this step", go: "Show me jobs", saving: "Saving...",
    needRole: "Add at least one role.", needMarket: "Pick at least one place.",
    errs: { unsupported: "Can't read this file. Use PDF, .docx or .txt.", too_big: "File is larger than 8 MB.", empty_file: "The file looks empty." } as Record<string, string>,
  },
};

const MARKETS = ["CA", "US", "EU", "VN", "APAC", "REMOTE"] as const;

export default function Welcome({ lang, pct: pct0, roles: r0, prefs }: { lang: Lang; pct: number; roles: string[]; prefs: PrefsT }) {
  const c = C[lang];
  const router = useRouter();
  const [step, setStep] = useState(pct0 >= 30 ? 2 : 1);
  const [pct, setPct] = useState(pct0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [roles, setRoles] = useState(r0.join(", "));
  const [tracks, setTracks] = useState<string[]>(prefs.tracks);
  const [markets, setMarkets] = useState<string[]>(prefs.markets);
  const [auth, setAuth] = useState(prefs.workAuthCA);

  async function upload(f: File) {
    setErr(""); setBusy(true);
    const fd = new FormData(); fd.append("file", f); fd.append("lang", lang);
    const r = await fetch("/api/cv/upload", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(c.errs[j.error] || j.error || String(r.status));
    setPct(j.completeness);
    if (j.cv?.targetRoles?.length && !roles) setRoles(j.cv.targetRoles.join(", "));
    setStep(2);
  }

  async function save() {
    const list = roles.split(",").map((s) => s.trim()).filter(Boolean);
    if (!list.length) return setErr(c.needRole);
    if (!markets.length) return setErr(c.needMarket);
    setErr(""); setBusy(true);
    const r = await fetch("/api/onboarding", { method: "POST", body: JSON.stringify({ targetRoles: list, tracks, markets, workAuthCA: auth }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || String(r.status));
    setStep(3);
  }

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const box = "flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-sm cursor-pointer has-[:checked]:border-brand has-[:checked]:bg-brand-wash";

  return (
    <div className="mx-auto grid max-w-2xl gap-6 py-6">
      <div className="flex items-center gap-2" aria-hidden>{[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-line"}`} />)}</div>
      <span className="caption">{c.step(step)}</span>

      {step === 1 && (
        <section className="sheet grid gap-4">
          <div><h1 className="text-2xl">{c.s1}</h1><p className="mt-1 text-ink-soft">{c.s1sub}</p></div>
          <input id="w-cv" type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
          <label htmlFor="w-cv" className={`btn-primary w-fit cursor-pointer px-5 py-3 text-base ${busy ? "pointer-events-none opacity-60" : ""}`}>{busy ? c.reading : c.upload}</label>
          {busy && <div className="h-1 overflow-hidden rounded-full bg-line"><div className="h-full w-1/3 animate-[slide_1.4s_ease-in-out_infinite] bg-brand" /></div>}
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href="/profile?wizard=1" className="text-brand hover:underline">{c.noCv}</Link>
            {pct > 0 && <span className="text-ink-mute">{c.done(pct)}</span>}
            <button className="text-ink-soft hover:text-ink" onClick={() => setStep(2)}>{c.skip}</button>
          </div>
          {err && <p className="text-sm text-bad" role="alert">{err}</p>}
        </section>
      )}

      {step === 2 && (
        <section className="sheet grid gap-5">
          <div><h1 className="text-2xl">{c.s2}</h1><p className="mt-1 text-ink-soft">{c.s2sub}</p></div>
          {pct > 0 && <p className="text-sm text-good">{c.done(pct)}</p>}
          <label className="grid gap-1"><span className="font-semibold">{c.roles}</span>
            <input className="input" value={roles} onChange={(e) => setRoles(e.target.value)} placeholder={c.rolesHint} />
            <span className="text-xs text-ink-mute">{c.rolesHint}</span>
          </label>
          <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">{c.tracks}</legend>
            <div className="flex flex-wrap gap-2">
              {[["traditional", c.trad], ["web3", c.web3]].map(([k, v]) => (
                <label key={k} className={box}><input type="checkbox" className="h-4 w-4 accent-[#2B4DD8]" checked={tracks.includes(k)} onChange={() => toggle(tracks, setTracks, k)} />{v}</label>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">{c.markets}</legend>
            <p className="-mt-1 text-xs text-ink-mute">{c.marketsHint}</p>
            <div className="flex flex-wrap gap-2">
              {MARKETS.map((m) => (
                <label key={m} className={box}><input type="checkbox" className="h-4 w-4 accent-[#2B4DD8]" checked={markets.includes(m)} onChange={() => toggle(markets, setMarkets, m)} />{c.mk[m]}</label>
              ))}
            </div>
          </fieldset>
          {markets.includes("CA") && (
            <label className="grid gap-1"><span className="font-semibold">{c.auth}</span>
              <select className="input sm:w-auto" value={auth} onChange={(e) => setAuth(e.target.value as PrefsT["workAuthCA"])}>
                {Object.entries(c.au).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          )}
          {err && <p className="text-sm text-bad" role="alert">{err}</p>}
          <div className="flex justify-between gap-2">
            <button className="btn" onClick={() => setStep(1)}>{c.back}</button>
            <button className="btn-primary" onClick={save} disabled={busy}>{busy ? c.saving : c.next}</button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="sheet grid gap-4 text-center">
          <div aria-hidden className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-good/15 text-2xl text-good">✓</div>
          <h1 className="text-2xl">{c.s3}</h1>
          <p className="text-ink-soft">{c.s3sub}</p>
          <button className="btn-primary mx-auto px-5 py-3 text-base" onClick={() => { router.push("/jobs"); router.refresh(); }}>{c.go}</button>
        </section>
      )}
    </div>
  );
}
