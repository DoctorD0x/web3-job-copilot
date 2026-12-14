"use client";
import { useEffect, useRef, useState } from "react";
import type { CVT } from "@/lib/cv";
import type { Lang } from "@/lib/i18n";
import CVView from "@/components/CVView";
import { STEPS, answersToMessage, checklist } from "@/lib/cv-guide";

type Msg = { role: "user" | "assistant"; content: string };

const opener = {
  vi: "Chào bạn. Mình sẽ giúp bạn dựng CV và portfolio. Cách nhanh nhất là tải CV cũ lên, hoặc trả lời bộ câu hỏi ở trên. Bạn cũng có thể kể trực tiếp ở đây: bạn đang nhắm vị trí nào, và công việc gần nhất của bạn là gì?",
  en: "Hi. I'll help you build your CV and portfolio. The fastest way is to upload your old CV or answer the questions above. You can also just tell me here: which roles are you aiming for, and what was your most recent job?",
};

const G = {
  vi: {
    guide: "3 cách để có CV", hideGuide: "Ẩn hướng dẫn", showGuide: "Xem hướng dẫn",
    upTitle: "Tải CV cũ lên", upText: "PDF, Word (.docx) hoặc .txt. AI đọc và điền sẵn mọi thứ, bạn chỉ sửa chỗ còn thiếu.", upBtn: "Chọn file CV", upDrop: "hoặc kéo file thả vào đây",
    upBusy: "Đang đọc CV... (khoảng 20 đến 40 giây)",
    qTitle: "Trả lời bộ câu hỏi", qText: "13 câu ngắn, mỗi câu có ví dụ mẫu. Hợp khi chưa có CV hoặc CV cũ quá sơ sài.", qBtn: "Bắt đầu trả lời",
    cTitle: "Trò chuyện với AI", cText: "Kể tự do trong khung chat bên dưới. AI hỏi thêm từng chút và tự ghi vào CV.", cBtn: "Mở khung chat",
    check: "Việc còn lại", saving: "Đang lưu vào CV...",
    errs: { unsupported: "File này chưa đọc được. Dùng PDF, .docx hoặc .txt.", too_big: "File lớn hơn 8 MB.", empty_file: "File gần như trống. Nếu là PDF scan, thử xuất lại thành PDF có chữ." } as Record<string, string>,
  },
  en: {
    guide: "3 ways to build your CV", hideGuide: "Hide guide", showGuide: "Show guide",
    upTitle: "Upload your old CV", upText: "PDF, Word (.docx) or .txt. The AI fills everything in, you only fix what's missing.", upBtn: "Choose CV file", upDrop: "or drop the file here",
    upBusy: "Reading your CV... (about 20 to 40 seconds)",
    qTitle: "Answer the questions", qText: "13 short questions, each with an example. Best if you have no CV or a thin one.", qBtn: "Start",
    cTitle: "Chat with the AI", cText: "Talk freely in the chat below. The AI asks follow-ups and writes your CV as you go.", cBtn: "Open chat",
    check: "Still to do", saving: "Saving to your CV...",
    errs: { unsupported: "Can't read this file. Use PDF, .docx or .txt.", too_big: "File is larger than 8 MB.", empty_file: "The file looks empty. If it's a scanned PDF, export it again with text." } as Record<string, string>,
  },
};

/** Read the agent's NDJSON stream, calling onText for each piece of the reply. */
async function streamAgent(message: string, lang: Lang, onText: (t: string) => void, onStatus: (s: string) => void) {
  const r = await fetch("/api/agent", { method: "POST", body: JSON.stringify({ message, lang }) });
  if (!r.ok || !r.body) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.error === "limit" ? (lang === "vi" ? "đã hết lượt chat miễn phí của tháng này" : "monthly free chat limit reached") : j.error || String(r.status));
  }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let done: { cv: CVT; completeness: number; reply: string } | null = null;
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!line.trim()) continue;
      const ev = JSON.parse(line);
      if (ev.t === "text") onText(ev.v);
      else if (ev.t === "status") onStatus(ev.v);
      else if (ev.t === "done") done = ev;
      else if (ev.t === "error") throw new Error(ev.v);
    }
  }
  if (!done) throw new Error("stream ended");
  return done;
}

export default function ProfileClient(props: {
  lang: Lang; d: Record<string, string>; initialCv: CVT; initialPct: number; initialMessages: Msg[]; handle: string; isPublic: boolean; openWizard?: boolean;
}) {
  const { lang, d } = props;
  const g = G[lang];
  const [cv, setCv] = useState(props.initialCv);
  const [pct, setPct] = useState(props.initialPct);
  const [msgs, setMsgs] = useState<Msg[]>(props.initialMessages.length ? props.initialMessages : [{ role: "assistant", content: opener[lang] }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"chat" | "cv">("chat");
  const [guide, setGuide] = useState(props.initialPct < 70);
  const [wizard, setWizard] = useState(!!props.openWizard);
  const [upBusy, setUpBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const chatRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [msgs, busy, upBusy]);

  async function send(textArg?: string, shown?: string) {
    const text = (textArg ?? input).trim();
    if (!text || busy) return;
    if (!textArg) setInput("");
    setErr(""); setBusy(true); setStatus(""); setTab("chat");
    setMsgs((m) => [...m, { role: "user", content: shown ?? text }, { role: "assistant", content: "" }]);
    const append = (t: string) => setMsgs((m) => { const c = [...m]; const last = c[c.length - 1]; c[c.length - 1] = { ...last, content: last.content + t }; return c; });
    try {
      const j = await streamAgent(text, lang, append, (s) => setStatus(s === "saving" ? g.saving : ""));
      setMsgs((m) => { const c = [...m]; if (!c[c.length - 1].content) c[c.length - 1] = { role: "assistant", content: j.reply || "OK" }; return c; });
      setCv(j.cv); setPct(j.completeness);
    } catch (e) {
      setMsgs((m) => (m[m.length - 1].role === "assistant" && !m[m.length - 1].content ? m.slice(0, -1) : m));
      setErr(`${d.error} (${e instanceof Error ? e.message : ""})`);
    } finally { setBusy(false); setStatus(""); }
  }

  async function upload(file: File) {
    if (upBusy) return;
    setErr(""); setUpBusy(true); setTab("chat");
    try {
      const f = new FormData(); f.append("file", file); f.append("lang", lang);
      const r = await fetch("/api/cv/upload", { method: "POST", body: f });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(g.errs[j.error] || j.error || String(r.status));
      setMsgs((m) => [...m, { role: "user", content: j.userNote }, { role: "assistant", content: j.reply }]);
      setCv(j.cv); setPct(j.completeness);
    } catch (e) {
      setErr(`${d.error} (${e instanceof Error ? e.message : ""})`);
    } finally { setUpBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  const list = checklist(cv, lang);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>{d.navProfile}</h1>
          <p className="mt-1 text-ink-soft">{d.completeness}: <b className="num text-ink">{pct}%</b></p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn" onClick={() => setGuide((x) => !x)} aria-expanded={guide}>{guide ? g.hideGuide : g.showGuide}</button>
          <div className="flex gap-1 rounded-lg border border-line bg-panel p-0.5 text-sm lg:hidden">
            {(["chat", "cv"] as const).map((x) => (
              <button key={x} onClick={() => setTab(x)} aria-pressed={tab === x} className={`rounded-md px-3 py-1 ${tab === x ? "bg-ink text-white" : ""}`}>{x === "chat" ? "Chat" : "CV"}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand transition-all" style={{ width: `${pct}%` }} /></div>

      {guide && !wizard && (
        <section aria-label={g.guide} className="grid gap-3">
          <h2 className="text-base">{g.guide}</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div
              className={`sheet grid content-start gap-2 border-2 border-dashed ${drag ? "border-brand bg-brand-wash" : "border-line"}`}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f) upload(f); }}
            >
              <span className="caption">1</span>
              <h3 className="text-base">{g.upTitle}</h3>
              <p className="text-sm text-ink-soft">{g.upText}</p>
              <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" className="sr-only" id="cv-file"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
              <label htmlFor="cv-file" className={`btn-primary w-fit cursor-pointer ${upBusy ? "pointer-events-none opacity-60" : ""}`}>{upBusy ? g.upBusy : g.upBtn}</label>
              <span className="text-xs text-ink-mute">{g.upDrop}</span>
            </div>
            <div className="sheet grid content-start gap-2">
              <span className="caption">2</span>
              <h3 className="text-base">{g.qTitle}</h3>
              <p className="text-sm text-ink-soft">{g.qText}</p>
              <button className="btn w-fit" onClick={() => setWizard(true)}>{g.qBtn}</button>
            </div>
            <div className="sheet grid content-start gap-2">
              <span className="caption">3</span>
              <h3 className="text-base">{g.cTitle}</h3>
              <p className="text-sm text-ink-soft">{g.cText}</p>
              <button className="btn w-fit" onClick={() => { setTab("chat"); chatRef.current?.focus(); chatRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>{g.cBtn}</button>
            </div>
          </div>
        </section>
      )}

      {wizard && <Wizard lang={lang} onCancel={() => setWizard(false)} onSubmit={(a) => {
        setWizard(false); setGuide(false);
        const msg = answersToMessage(lang, a);
        send(msg, msg);
      }} />}

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <section className={`sheet flex h-[70vh] min-h-[480px] flex-col p-0 ${tab === "cv" ? "hidden lg:flex" : ""}`} aria-label="Chat">
          <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {msgs.map((m, i) => m.content ? (
              <div key={i} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "ml-auto bg-brand text-white" : "bg-paper"}`}>{m.content}</div>
            ) : null)}
            {(busy && !msgs[msgs.length - 1]?.content) || upBusy ? (
              <div className="flex w-fit items-center gap-2 rounded-2xl bg-paper px-3.5 py-2.5 text-sm text-ink-mute"><Dots />{upBusy ? g.upBusy : d.thinking}</div>
            ) : null}
            {busy && status && <div className="w-fit rounded-2xl bg-paper px-3.5 py-2 text-xs text-ink-mute">{status}</div>}
          </div>
          {err && <p className="px-4 pb-2 text-sm text-bad">{err}</p>}
          <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <label htmlFor="chat-input" className="sr-only">{d.chatPlaceholder}</label>
            <textarea ref={chatRef} id="chat-input" className="input min-h-[44px] flex-1 resize-y" rows={2} value={input} placeholder={d.chatPlaceholder}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <div className="flex flex-col gap-1 self-end">
              <label htmlFor="cv-file-2" title={g.upBtn} className={`btn cursor-pointer justify-center px-2.5 ${upBusy ? "pointer-events-none opacity-60" : ""}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M21.4 11.1l-9.2 9.2a6 6 0 01-8.5-8.5l9.2-9.2a4 4 0 015.7 5.7l-9.2 9.2a2 2 0 01-2.8-2.8l8.5-8.5" /></svg>
                <span className="sr-only">{g.upBtn}</span>
              </label>
              <input id="cv-file-2" type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
              <button className="btn-primary" disabled={busy || !input.trim()}>{d.send}</button>
            </div>
          </form>
        </section>

        <section className={`grid content-start gap-4 ${tab === "chat" ? "hidden lg:grid" : ""}`}>
          <div className="sheet">
            <h2 className="mb-2 text-base">{g.check}</h2>
            <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
              {list.map((x) => (
                <li key={x.label} className={`flex items-center gap-2 ${x.done ? "text-ink-mute line-through" : ""}`}>
                  <span aria-hidden className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] text-white ${x.done ? "bg-good" : "border border-line bg-panel"}`}>{x.done ? "✓" : ""}</span>
                  {x.label}
                </li>
              ))}
            </ul>
          </div>
          <div className="sheet max-h-[70vh] overflow-y-auto">
            <h2 className="mb-3 text-base">{d.cvPreview}</h2>
            <CVView cv={cv} compact />
          </div>
          <PortfolioSettings d={d} handle={props.handle} isPublic={props.isPublic} />
        </section>
      </div>
    </div>
  );
}

function Dots() {
  return <span className="flex gap-1" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-mute" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>;
}

const W = {
  vi: { step: (a: number, b: number) => `Bước ${a}/${b}`, ex: "Ví dụ", useEx: "Dùng làm mẫu", back: "Quay lại", next: "Tiếp", finish: "Gửi cho AI viết CV", cancel: "Đóng", skip: "Bỏ trống được, AI sẽ hỏi lại sau.", need: "Trả lời ít nhất 3 câu trước khi gửi." },
  en: { step: (a: number, b: number) => `Step ${a}/${b}`, ex: "Example", useEx: "Use as template", back: "Back", next: "Next", finish: "Send to the AI to write my CV", cancel: "Close", skip: "You can leave any blank; the AI will ask later.", need: "Answer at least 3 questions first." },
};

function Wizard({ lang, onSubmit, onCancel }: { lang: Lang; onSubmit: (a: Record<string, string>) => void; onCancel: () => void }) {
  const w = W[lang];
  const KEY = "cv-wizard-draft";
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } });
  const [warn, setWarn] = useState("");
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} }, [a]);
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  const filled = Object.values(a).filter((v) => v.trim()).length;
  return (
    <section className="sheet grid gap-5" aria-label={w.step(step + 1, STEPS.length)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="caption">{w.step(step + 1, STEPS.length)}</span>
          <h2 className="text-lg">{s.title[lang]}</h2>
        </div>
        <div className="flex gap-1.5" aria-hidden>{STEPS.map((_, i) => <span key={i} className={`h-1.5 w-8 rounded-full ${i <= step ? "bg-brand" : "bg-line"}`} />)}</div>
      </div>
      <div className="grid gap-5">
        {s.qs.map((q) => (
          <div key={q.id} className="grid gap-1.5">
            <label htmlFor={`q-${q.id}`} className="font-semibold">{q.q[lang]}</label>
            <p className="text-sm text-ink-soft">{q.hint[lang]}</p>
            {q.long
              ? <textarea id={`q-${q.id}`} className="input min-h-[84px]" rows={3} value={a[q.id] || ""} placeholder={q.ex[lang]} onChange={(e) => setA({ ...a, [q.id]: e.target.value })} />
              : <input id={`q-${q.id}`} className="input" value={a[q.id] || ""} placeholder={q.ex[lang]} onChange={(e) => setA({ ...a, [q.id]: e.target.value })} />}
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-mute">
              <span>{w.ex}: {q.ex[lang]}</span>
              {!a[q.id] && <button type="button" className="text-brand hover:underline" onClick={() => setA({ ...a, [q.id]: q.ex[lang] })}>{w.useEx}</button>}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-ink-mute">{w.skip}</p>
      {warn && <p className="text-sm text-bad">{warn}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="btn" onClick={onCancel}>{w.cancel}</button>
        <div className="flex gap-2">
          {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>{w.back}</button>}
          {!last && <button className="btn-primary" onClick={() => setStep(step + 1)}>{w.next}</button>}
          {last && <button className="btn-primary" onClick={() => {
            if (filled < 3) return setWarn(w.need);
            try { localStorage.removeItem(KEY); } catch {}
            onSubmit(a);
          }}>{w.finish}</button>}
        </div>
      </div>
    </section>
  );
}

function PortfolioSettings({ d, handle: h0, isPublic: p0 }: { d: Record<string, string>; handle: string; isPublic: boolean }) {
  const [handle, setHandle] = useState(h0);
  const [pub, setPub] = useState(p0);
  const [msg, setMsg] = useState("");
  async function save() {
    const r = await fetch("/api/profile", { method: "POST", body: JSON.stringify({ handle, portfolio_public: pub }) });
    const j = await r.json();
    setMsg(r.ok ? d.saved : j.error === "handle_taken" ? "Handle taken" : j.error === "handle_short" ? "Min 3 characters" : `${d.error} (${j.error || r.status})`);
  }
  return (
    <div className="sheet grid gap-3">
      <div className="grid gap-1">
        <label htmlFor="handle" className="caption">{d.handle}</label>
        <div className="flex items-center gap-2">
          <span className="text-sm text-ink-mute">/p/</span>
          <input id="handle" className="input" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="doctord" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input id="public" type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} className="h-4 w-4 accent-[#2B4DD8]" />
        {d.publicPortfolio}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" onClick={save}>{d.save}</button>
        {pub && handle && <a className="btn" href={`/p/${handle}`} target="_blank" rel="noreferrer">{d.viewPortfolio}</a>}
        {msg && <span className="text-sm text-ink-soft">{msg}</span>}
      </div>
    </div>
  );
}
