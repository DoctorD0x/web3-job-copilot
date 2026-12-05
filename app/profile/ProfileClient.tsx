"use client";
import { useEffect, useRef, useState } from "react";
import type { CVT } from "@/lib/cv";
import type { Lang } from "@/lib/i18n";
import CVView from "@/components/CVView";

type Msg = { role: "user" | "assistant"; content: string };

const opener = {
  vi: "Chào bạn. Mình sẽ giúp bạn dựng CV và portfolio. Bạn có thể dán CV cũ hoặc nội dung LinkedIn vào đây, hoặc kể cho mình: bạn đang nhắm vị trí nào, và công việc gần nhất của bạn là gì?",
  en: "Hi. I'll help you build your CV and portfolio. Paste your old CV or LinkedIn text here, or tell me: which roles are you aiming for, and what was your most recent job?",
};

export default function ProfileClient(props: {
  lang: Lang; d: Record<string, string>; initialCv: CVT; initialPct: number; initialMessages: Msg[]; handle: string; isPublic: boolean;
}) {
  const { lang, d } = props;
  const [cv, setCv] = useState(props.initialCv);
  const [pct, setPct] = useState(props.initialPct);
  const [msgs, setMsgs] = useState<Msg[]>(props.initialMessages.length ? props.initialMessages : [{ role: "assistant", content: opener[lang] }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"chat" | "cv">("chat");
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [msgs, busy]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput(""); setErr(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", content: text }]);
    try {
      const r = await fetch("/api/agent", { method: "POST", body: JSON.stringify({ message: text, lang }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || String(r.status));
      setMsgs((m) => [...m, { role: "assistant", content: j.reply || "OK" }]);
      setCv(j.cv); setPct(j.completeness);
    } catch (e) {
      setErr(`${d.error} (${e instanceof Error ? e.message : ""})`);
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>{d.navProfile}</h1>
          <p className="mt-1 text-ink-soft">{d.completeness}: <b className="num text-ink">{pct}%</b></p>
        </div>
        <div className="flex gap-1 rounded-lg border border-line bg-panel p-0.5 text-sm lg:hidden">
          {(["chat", "cv"] as const).map((x) => (
            <button key={x} onClick={() => setTab(x)} aria-pressed={tab === x} className={`rounded-md px-3 py-1 ${tab === x ? "bg-ink text-white" : ""}`}>{x === "chat" ? "Chat" : "CV"}</button>
          ))}
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand transition-all" style={{ width: `${pct}%` }} /></div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <section className={`sheet flex h-[70vh] min-h-[480px] flex-col p-0 ${tab === "cv" ? "hidden lg:flex" : ""}`} aria-label="Chat">
          <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "ml-auto bg-brand text-white" : "bg-paper"}`}>{m.content}</div>
            ))}
            {busy && <div className="w-fit rounded-2xl bg-paper px-3.5 py-2.5 text-sm text-ink-mute">{d.thinking}</div>}
          </div>
          {err && <p className="px-4 pb-2 text-sm text-bad">{err}</p>}
          <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <label htmlFor="chat-input" className="sr-only">{d.chatPlaceholder}</label>
            <textarea id="chat-input" className="input min-h-[44px] flex-1 resize-y" rows={2} value={input} placeholder={d.chatPlaceholder}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <button className="btn-primary self-end" disabled={busy || !input.trim()}>{d.send}</button>
          </form>
        </section>

        <section className={`grid content-start gap-4 ${tab === "chat" ? "hidden lg:grid" : ""}`}>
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
