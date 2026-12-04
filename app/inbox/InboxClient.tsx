"use client";
import { useState } from "react";
import type { Lang } from "@/lib/i18n";
import type { InboxAnalysis } from "@/app/api/inbox/route";

export type Item = { id: string; sender: string | null; channel: string | null; body: string; analysis: InboxAnalysis; created_at: string };

const C = {
  vi: { channel: "Kênh", message: "Tin nhắn", translation: "Bản dịch", intent: "Họ muốn gì", asks: "Bạn cần trả lời", links: "Đường link", checks: "Nên kiểm tra",
    level: { likely_legit: "Có vẻ uy tín", unclear: "Chưa rõ", suspicious: "Đáng ngờ" }, lv: { ok: "Ổn", check: "Kiểm tra trước", avoid: "Đừng mở" }, history: "Đã phân tích", del: "Xoá" },
  en: { channel: "Channel", message: "Message", translation: "Translation", intent: "What they want", asks: "What you need to answer", links: "Links", checks: "Worth checking",
    level: { likely_legit: "Looks legitimate", unclear: "Unclear", suspicious: "Suspicious" }, lv: { ok: "OK", check: "Check first", avoid: "Don't open" }, history: "Analyzed", del: "Delete" },
};
const levelTone = { likely_legit: "text-good", unclear: "text-warn", suspicious: "text-bad" } as const;
const linkTone = { ok: "text-good", check: "text-warn", avoid: "text-bad" } as const;

export default function InboxClient({ lang, d, initial }: { lang: Lang; d: Record<string, string>; initial: Item[] }) {
  const c = C[lang];
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState<string | null>(initial[0]?.id || null);
  const [body, setBody] = useState("");
  const [sender, setSender] = useState("");
  const [channel, setChannel] = useState("LinkedIn");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function analyze() {
    setBusy(true); setErr("");
    const r = await fetch("/api/inbox", { method: "POST", body: JSON.stringify({ body, sender: sender || undefined, channel }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(d.error); return; }
    const it: Item = { id: j.id, sender: sender || null, channel, body, analysis: j.analysis, created_at: j.created_at };
    setItems((x) => [it, ...x]); setOpen(j.id); setBody(""); setSender("");
  }
  async function remove(id: string) {
    setItems((x) => x.filter((i) => i.id !== id));
    await fetch(`/api/inbox?id=${id}`, { method: "DELETE" });
  }
  const cur = items.find((i) => i.id === open);

  return (
    <div className="grid gap-5">
      <div><h1>{d.navInbox}</h1><p className="mt-1 max-w-2xl text-ink-soft">{d.inboxIntro}</p></div>
      <form className="sheet grid gap-3" onSubmit={(e) => { e.preventDefault(); analyze(); }}>
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <label className="grid gap-1"><span className="caption">{d.sender}</span><input className="input" value={sender} onChange={(e) => setSender(e.target.value)} /></label>
          <label className="grid gap-1"><span className="caption">{c.channel}</span>
            <select className="input" value={channel} onChange={(e) => setChannel(e.target.value)}>{["LinkedIn", "Email", "Telegram", "X", "Facebook", "Zalo", "Lark", "Other"].map((x) => <option key={x}>{x}</option>)}</select>
          </label>
        </div>
        <label className="grid gap-1"><span className="caption">{c.message}</span><textarea className="input min-h-[140px]" value={body} onChange={(e) => setBody(e.target.value)} required /></label>
        <div className="flex items-center gap-3">
          <button className="btn-primary" disabled={busy || body.trim().length < 5}>{busy ? d.thinking : d.analyze}</button>
          {err && <span className="text-sm text-bad">{err}</span>}
        </div>
      </form>

      {items.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
          <nav aria-label={c.history}>
            <ul className="sheet divide-y divide-line p-0">
              {items.map((i) => (
                <li key={i.id}>
                  <button onClick={() => setOpen(i.id)} aria-current={open === i.id} className={`grid w-full gap-0.5 p-3 text-left ${open === i.id ? "bg-brand-wash" : "hover:bg-paper"}`}>
                    <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                      <span className="truncate">{i.sender || i.channel || "?"}</span>
                      <span className={`shrink-0 text-xs ${levelTone[i.analysis.legitimacy?.level || "unclear"]}`}>{c.level[i.analysis.legitimacy?.level || "unclear"]}</span>
                    </span>
                    <span className="line-clamp-2 text-xs text-ink-soft">{i.analysis.summary}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          {cur && <Detail item={cur} c={c} d={d} onDelete={() => remove(cur.id)} />}
        </div>
      )}
    </div>
  );
}

function Detail({ item, c, d, onDelete }: { item: Item; c: (typeof C)["vi"]; d: Record<string, string>; onDelete: () => void }) {
  const a = item.analysis;
  const [copied, setCopied] = useState(-1);
  const L = a.legitimacy;
  return (
    <article className="grid content-start gap-4">
      <section className="sheet grid gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="text-[15px] font-medium leading-relaxed">{a.summary}</p>
          <div className="text-right">
            <p className={`num text-2xl font-extrabold ${levelTone[L.level]}`}>{L.score}</p>
            <p className={`text-xs font-semibold ${levelTone[L.level]}`}>{d.legit}: {c.level[L.level]}</p>
          </div>
        </div>
        <div><h3 className="caption mb-1">{c.intent}</h3><p className="text-[15px]">{a.intent}</p></div>
        {a.asks?.length > 0 && <div><h3 className="caption mb-1">{c.asks}</h3><ul className="grid gap-1 text-[15px]">{a.asks.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
      </section>
      {(L.flags.length > 0 || L.checks.length > 0) && (
        <section className="sheet grid gap-3 sm:grid-cols-2">
          {L.flags.length > 0 && <ul className="grid gap-1 text-sm text-bad">{L.flags.map((x, i) => <li key={i}>{x}</li>)}</ul>}
          {L.checks.length > 0 && <div><h3 className="caption mb-1">{c.checks}</h3><ul className="grid gap-1 text-sm">{L.checks.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        </section>
      )}
      {a.links?.length > 0 && (
        <section className="sheet p-0"><h3 className="caption px-5 pt-4">{c.links}</h3>
          <ul className="divide-y divide-line">{a.links.map((l, i) => (
            <li key={i} className="grid gap-1 px-5 py-3 text-sm"><span className="break-all font-medium">{l.url}</span><span><b className={linkTone[l.verdict]}>{c.lv[l.verdict]}</b>, {l.why}</span></li>
          ))}</ul>
        </section>
      )}
      <section className="grid gap-3"><h2 className="text-base">{d.replies}</h2>
        {a.replies?.map((r, i) => (
          <div key={i} className="sheet grid gap-2">
            <div className="flex items-center justify-between gap-3"><h3 className="text-sm">{r.label}</h3>
              <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(r.text); setCopied(i); setTimeout(() => setCopied(-1), 1500); } catch {} }}>{copied === i ? d.copied : d.copy}</button>
            </div>
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{r.text}</p>
          </div>
        ))}
      </section>
      <details className="sheet"><summary className="cursor-pointer text-sm font-medium">{c.message}{a.translation ? ` / ${c.translation}` : ""}</summary>
        <p className="mt-3 whitespace-pre-wrap text-sm text-ink-soft">{item.body}</p>
        {a.translation && <p className="mt-3 whitespace-pre-wrap border-t border-line pt-3 text-sm">{a.translation}</p>}
      </details>
      <button className="w-fit text-sm text-ink-mute hover:text-bad" onClick={onDelete}>{c.del}</button>
    </article>
  );
}
