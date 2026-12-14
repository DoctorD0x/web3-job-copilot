"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/i18n";

const C = {
  vi: {
    title: "Tạo hồ sơ ứng tuyển mới", sub: "Dán link job hoặc nội dung JD. AI đọc JD, so với CV của bạn, rồi viết CV riêng và thư xin việc.",
    linkTab: "Dán link job", textTab: "Dán nội dung JD",
    link: "Link job", linkHint: "LinkedIn, trang tuyển dụng công ty, Greenhouse, Lever, Ashby, Moledao... AI tự đọc trang.",
    jd: "Nội dung JD", jdHint: "Copy toàn bộ JD từ trang tuyển dụng rồi dán vào đây.",
    company: "Công ty", role: "Vị trí", optional: "(không bắt buộc, AI tự điền)",
    go: "Tạo CV và thư", working: "Đang làm...",
    steps: ["Đọc JD", "So với CV của bạn", "Viết CV riêng và thư xin việc"], wait: "Thường mất 40 đến 90 giây. Đừng đóng trang.",
    retry: "Thử lại", usePaste: "Chuyển sang dán nội dung JD",
    errs: {
      cv_incomplete: "CV còn thiếu nhiều. Vào CV & Portfolio hoàn thiện CV trước (ít nhất 30%).",
      link_unreadable: "Không đọc được JD từ link này (trang cần đăng nhập hoặc chặn máy đọc). Hãy copy nội dung JD và dán vào tab bên cạnh.",
      bad_link: "Link chưa đúng. Link phải bắt đầu bằng https://",
      job_not_found: "Job này không còn trong hệ thống. Mở trang job, copy link và dán vào đây.",
      timeout: "Máy chủ xử lý quá lâu. Bấm Thử lại.",
      limit: "Bạn đã dùng hết lượt viết hồ sơ miễn phí của tháng này.",
    } as Record<string, string>,
  },
  en: {
    title: "New application", sub: "Paste a job link or the JD. The AI reads it, compares it with your CV, then writes a tailored CV and cover letter.",
    linkTab: "Paste job link", textTab: "Paste JD text",
    link: "Job link", linkHint: "LinkedIn, company career pages, Greenhouse, Lever, Ashby, Moledao... The AI reads the page.",
    jd: "Job description", jdHint: "Copy the whole JD from the job page and paste it here.",
    company: "Company", role: "Role", optional: "(optional, the AI fills it in)",
    go: "Write CV and letter", working: "Working...",
    steps: ["Reading the JD", "Comparing with your CV", "Writing your CV and cover letter"], wait: "Creating the application...",
    retry: "Try again", usePaste: "Switch to pasting the JD",
    errs: {
      cv_incomplete: "Your CV needs more detail first (at least 30%). Go to CV & Portfolio.",
      link_unreadable: "Couldn't read a JD from this link (login wall or blocked). Copy the JD text and paste it in the other tab.",
      bad_link: "That link isn't valid. It must start with https://",
      job_not_found: "This job is no longer in the system. Open the job page, copy the link and paste it here.",
      timeout: "The server took too long. Click Try again.",
      limit: "You've used this month's free applications.",
    } as Record<string, string>,
  },
};

function Progress({ c, step }: { c: (typeof C)["vi"]; step: number }) {
  return (
    <div className="grid gap-3" role="status" aria-live="polite">
      <ol className="grid gap-2">
        {c.steps.map((s, i) => (
          <li key={s} className={`flex items-center gap-2.5 text-sm ${i < step ? "text-ink-mute" : i === step ? "font-semibold text-ink" : "text-ink-mute"}`}>
            <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] ${i < step ? "bg-good text-white" : i === step ? "border-2 border-brand border-t-transparent animate-spin" : "border border-line"}`}>{i < step ? "✓" : ""}</span>
            {s}
          </li>
        ))}
      </ol>
      <p className="text-xs text-ink-mute">{c.wait}</p>
    </div>
  );
}

export default function ApplyStart({ d, lang, job }: { d: Record<string, string>; lang: Lang; job: { id: string; company: string; title: string } | null }) {
  const c = C[lang];
  const router = useRouter();
  const [mode, setMode] = useState<"link" | "text">("link");
  const [link, setLink] = useState("");
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [errCode, setErrCode] = useState("");
  const started = useRef(false);

  async function run(body: object) {
    setBusy(true); setErr(""); setErrCode(""); setStep(0);
    // The API is one request; move the checklist along on a timer so the wait feels honest.
    const t1 = setTimeout(() => setStep(1), "jd" in body ? 1500 : 8000);
    const t2 = setTimeout(() => setStep(2), "jd" in body ? 6000 : 16000);
    try {
      const r = await fetch("/api/apply", { method: "POST", body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({ error: r.status === 504 ? "timeout" : `http ${r.status}` }));
      if (r.ok && j.id) { router.push(`/apply/${j.id}`); return; }
      setErrCode(j.error || "");
      setErr(c.errs[j.error] || `${d.error} (${j.error || r.status})`);
    } catch (e) {
      setErr(`${d.error} (${e instanceof Error ? e.message : "network"})`);
    } finally { clearTimeout(t1); clearTimeout(t2); setBusy(false); }
  }
  useEffect(() => { if (job && !started.current) { started.current = true; run({ job_id: job.id }); } }, [job]); // eslint-disable-line react-hooks/exhaustive-deps

  if (job) return (
    <div className="sheet grid gap-4">
      <div>
        <p className="font-semibold">{job.title}</p>
        <p className="text-sm text-ink-soft">{job.company}</p>
      </div>
      {busy && <Progress c={c} step={step} />}
      {err && (
        <div className="grid gap-3">
          <p className="text-sm text-bad" role="alert">{err}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary w-fit" onClick={() => run({ job_id: job.id })}>{c.retry}</button>
            <button className="btn w-fit" onClick={() => router.push("/apply")}>{c.usePaste}</button>
          </div>
        </div>
      )}
    </div>
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (mode === "link") run({ link: link.trim(), company: company || undefined, title: title || undefined });
    else run({ company: company || undefined, title: title || undefined, jd });
  };

  return (
    <form className="sheet grid gap-4" onSubmit={submit}>
      <div>
        <h2 className="text-lg">{c.title}</h2>
        <p className="mt-1 text-sm text-ink-soft">{c.sub}</p>
      </div>
      <div className="grid w-full grid-cols-2 gap-1 rounded-lg border border-line bg-paper p-1 text-sm sm:w-fit" role="tablist">
        {(["link", "text"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(""); }}
            className={`rounded-md px-4 py-1.5 font-semibold ${mode === m ? "bg-panel text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}>
            {m === "link" ? c.linkTab : c.textTab}
          </button>
        ))}
      </div>

      {mode === "link" ? (
        <label className="grid gap-1">
          <span className="caption">{c.link}</span>
          <input className="input" type="url" inputMode="url" required value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.linkedin.com/jobs/view/..." />
          <span className="text-xs text-ink-mute">{c.linkHint}</span>
        </label>
      ) : (
        <label className="grid gap-1">
          <span className="caption">{c.jd}</span>
          <textarea className="input min-h-[200px]" value={jd} onChange={(e) => setJd(e.target.value)} required minLength={80} />
          <span className="text-xs text-ink-mute">{c.jdHint}</span>
        </label>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1"><span className="caption">{c.company} <span className="normal-case tracking-normal text-ink-mute">{c.optional}</span></span>
          <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
        <label className="grid gap-1"><span className="caption">{c.role} <span className="normal-case tracking-normal text-ink-mute">{c.optional}</span></span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      </div>

      {busy ? <Progress c={c} step={step} /> : (
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary">{c.go}</button>
          {err && <span className="text-sm text-bad" role="alert">{err}</span>}
          {errCode === "link_unreadable" && <button type="button" className="text-sm text-brand hover:underline" onClick={() => { setMode("text"); setErr(""); }}>{c.usePaste}</button>}
        </div>
      )}
    </form>
  );
}
