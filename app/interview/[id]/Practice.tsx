"use client";
import { useEffect, useRef, useState } from "react";
import FitMeter from "@/components/FitMeter";
import type { Lang } from "@/lib/i18n";
import type { QSet, Feedback } from "@/lib/interview";
import { useVoices, goodVoices, speak, langOf, savedVoice, saveVoice } from "@/lib/voice";

const C = {
  vi: { brief: "Tóm tắt buổi phỏng vấn", practice: "Luyện tập", tests: "Họ sẽ kiểm tra", pitch: "Giới thiệu 60 giây", ask: "Câu nên hỏi lại", traps: "Tránh nói",
    target: "Mục tiêu", why: "Vì sao họ hỏi", points: "Ý bắt buộc", show: "Xem gợi ý", hide: "Ẩn gợi ý", hear: "Nghe câu hỏi", next: "Câu tiếp", prev: "Câu trước",
    strengths: "Làm tốt", fixes: "Cần sửa", missing: "Còn thiếu", rewrite: "Bản gọn hơn của bạn", noMic: "Trình duyệt này không hỗ trợ nhận giọng nói. Hãy gõ câu trả lời, hoặc dùng Chrome.", typeOr: "Bấm Nói để trả lời bằng giọng, hoặc gõ vào đây.", best: "Điểm cao nhất", sec: "giây" },
  en: { brief: "Interview brief", practice: "Practice", tests: "What they test", pitch: "60 second pitch", ask: "Questions to ask them", traps: "Avoid saying",
    target: "Target", why: "Why they ask", points: "Must-hit points", show: "Show hints", hide: "Hide hints", hear: "Hear question", next: "Next", prev: "Previous",
    strengths: "What worked", fixes: "Fix", missing: "Missing", rewrite: "Your answer, tighter", noMic: "This browser has no speech recognition. Type your answer, or use Chrome.", typeOr: "Press Speak to answer out loud, or type here.", best: "Best score", sec: "s" },
};

type SR = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

export default function Practice({ lang, d, id, company, round, set, best: best0 }: { lang: Lang; d: Record<string, string>; id: string; company: string; round: string; set: QSet; best: Record<string, number>; last: Feedback | null }) {
  const c = C[lang];
  const [tab, setTab] = useState<"brief" | "practice">("practice");
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [hints, setHints] = useState(false);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [best, setBest] = useState(best0);
  const [canMic, setCanMic] = useState(true);
  const srRef = useRef<SR | null>(null);
  const t0 = useRef(0);
  const base = useRef("");
  const q = set.questions[i];
  const ansLang = /[ăâđêôơư]/i.test(set.questions[0]?.model || "") ? "vi-VN" : "en-US";

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    setCanMic(!!(W.SpeechRecognition || W.webkitSpeechRecognition));
  }, []);
  useEffect(() => { if (!rec) return; const t = setInterval(() => setSecs(Math.round((Date.now() - t0.current) / 1000)), 250); return () => clearInterval(t); }, [rec]);
  useEffect(() => { setAnswer(""); setFb(null); setSecs(0); setHints(false); stop(); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  function start() {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) { setCanMic(false); return; }
    const sr = new Ctor();
    sr.lang = ansLang; sr.continuous = true; sr.interimResults = true;
    base.current = answer ? answer.trim() + " " : "";
    sr.onresult = (e) => {
      let txt = "";
      for (let k = 0; k < e.results.length; k++) txt += e.results[k][0].transcript;
      setAnswer(base.current + txt.trim());
    };
    sr.onend = () => setRec(false);
    sr.onerror = () => setRec(false);
    srRef.current = sr;
    t0.current = Date.now() - secs * 1000;
    sr.start(); setRec(true);
  }
  function stop() { srRef.current?.stop(); srRef.current = null; setRec(false); }
  const voices = useVoices();
  const qLang = langOf(q.q);
  const choices = goodVoices(voices, qLang);
  const [voiceName, setVoiceName] = useState("");
  useEffect(() => { setVoiceName(savedVoice(qLang) || ""); }, [qLang]);
  function hear() { speak(q.q, voices, qLang); }
  async function grade() {
    stop(); setBusy(true);
    const r = await fetch("/api/interview/practice", { method: "POST", body: JSON.stringify({ set_id: id, qid: q.id, answer, seconds: secs }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setFb(j.feedback); setBest((b) => ({ ...b, [q.id]: Math.max(b[q.id] ?? 0, j.feedback.score) })); }
  }

  const over = q && secs > q.seconds * 1.4;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl md:text-3xl">{company}</h1><p className="text-ink-soft">{round}</p></div>
        <div className="flex gap-1 rounded-lg border border-line bg-panel p-0.5 text-sm">
          {(["practice", "brief"] as const).map((k) => <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`rounded-md px-3 py-1 ${tab === k ? "bg-ink text-white" : "text-ink-soft"}`}>{k === "brief" ? c.brief : c.practice}</button>)}
        </div>
      </div>

      {tab === "brief" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="sheet grid gap-2"><p className="font-semibold">{set.brief.interviewer}</p><p className="text-[15px] text-ink-soft">{set.brief.format}</p>
            <h3 className="caption mt-2">{c.tests}</h3><ul className="grid gap-1 text-[15px]">{set.brief.whatTheyTest.map((x, k) => <li key={k}>{x}</li>)}</ul></section>
          <section className="sheet"><h3 className="caption mb-2">{c.pitch}</h3><p className="whitespace-pre-wrap text-[15px] leading-relaxed">{set.pitch}</p></section>
          <section className="sheet"><h3 className="caption mb-2">{c.ask}</h3><ul className="grid gap-1.5 text-[15px]">{set.ask.map((x, k) => <li key={k}>{x}</li>)}</ul></section>
          <section className="sheet"><h3 className="caption mb-2">{c.traps}</h3><ul className="grid gap-1.5 text-[15px] text-warn">{set.traps.map((x, k) => <li key={k}>{x}</li>)}</ul></section>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <ol className="sheet h-fit divide-y divide-line p-0 text-sm max-lg:hidden">
            {set.questions.map((x, k) => (
              <li key={x.id}><button onClick={() => setI(k)} aria-current={i === k} className={`flex w-full items-start gap-2.5 p-3 text-left ${i === k ? "bg-brand-wash" : "hover:bg-paper"}`}>
                <span className="num w-5 shrink-0 font-bold text-brand">{k + 1}</span>
                <span className="line-clamp-2 flex-1">{x.q}</span>
                {best[x.id] !== undefined && <span className={`num shrink-0 text-xs font-bold ${best[x.id] >= 75 ? "text-good" : best[x.id] >= 50 ? "text-brand" : "text-warn"}`}>{best[x.id]}</span>}
              </button></li>
            ))}
          </ol>

          <section className="grid content-start gap-4">
            <div className="sheet grid gap-4">
              <div className="flex items-center justify-between gap-3 text-sm text-ink-soft">
                <span className="num">{i + 1} / {set.questions.length}, {q.category}</span>
                <span className="flex items-center gap-2">
                  {choices.length > 1 && (
                    <select className="max-w-[160px] rounded-md border border-line bg-panel px-1.5 py-1 text-xs" aria-label="Voice" value={voiceName || choices[0].name}
                      onChange={(e) => { setVoiceName(e.target.value); saveVoice(qLang, e.target.value); }}>
                      {choices.slice(0, 12).map((v) => <option key={v.name} value={v.name}>{v.name.replace(/\s*\(.*\)$/, "")}</option>)}
                    </select>
                  )}
                  <button className="hover:text-ink" onClick={hear}>{c.hear}</button>
                </span>
              </div>
              <h2 className="text-xl leading-snug md:text-2xl">{q.q}</h2>
              <div className="flex flex-wrap items-center gap-3">
                {canMic && <button className={rec ? "btn border-bad text-bad" : "btn-primary"} onClick={rec ? stop : start}>{rec ? d.stop : d.speak}</button>}
                <div className="flex flex-1 items-center gap-2 text-sm">
                  <div className="h-2 min-w-[120px] flex-1 overflow-hidden rounded-full bg-line"><div className={`h-full ${over ? "bg-warn" : "bg-brand"} transition-all`} style={{ width: `${Math.min(100, (secs / q.seconds) * 100)}%` }} /></div>
                  <span className={`num ${over ? "text-warn" : "text-ink-soft"}`}>{secs}{c.sec} / {q.seconds}{c.sec}</span>
                </div>
              </div>
              {!canMic && <p className="text-sm text-ink-mute">{c.noMic}</p>}
              <label className="sr-only" htmlFor="ans">{d.yourAnswer}</label>
              <textarea id="ans" className="input min-h-[160px] text-[15px] leading-relaxed" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={c.typeOr} />
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn-primary" onClick={grade} disabled={busy || answer.trim().length < 3}>{busy ? d.thinking : d.getFeedback}</button>
                <button className="btn" onClick={() => setHints((h) => !h)}>{hints ? c.hide : c.show}</button>
                <span className="ml-auto flex gap-2">
                  <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>{c.prev}</button>
                  <button className="btn" disabled={i === set.questions.length - 1} onClick={() => setI(i + 1)}>{c.next}</button>
                </span>
              </div>
            </div>

            {hints && (
              <div className="sheet grid gap-3">
                <div><h3 className="caption mb-1">{c.why}</h3><p className="text-[15px]">{q.why}</p></div>
                <div><h3 className="caption mb-1">{c.points}</h3><ul className="grid gap-1 text-[15px]">{q.points.map((x, k) => <li key={k}>{x}</li>)}</ul></div>
                <div><h3 className="caption mb-1">{d.modelAnswer}</h3><p className="whitespace-pre-wrap text-[15px] leading-relaxed">{q.model}</p></div>
              </div>
            )}

            {fb && (
              <div className="sheet grid gap-4" role="status">
                <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-[15px] font-medium">{fb.verdict}</p><FitMeter score={fb.score} size="lg" /></div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <FbList title={c.strengths} items={fb.strengths} cls="text-good" />
                  <FbList title={c.fixes} items={fb.fixes} cls="text-warn" />
                  <FbList title={c.missing} items={fb.missing} cls="text-bad" />
                </div>
                <div className="border-t border-line pt-3"><h3 className="caption mb-1">{c.rewrite}</h3><p className="whitespace-pre-wrap text-[15px] leading-relaxed">{fb.rewrite}</p></div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function FbList({ title, items, cls }: { title: string; items: string[]; cls: string }) {
  if (!items?.length) return null;
  return <div><h3 className={`caption mb-1 ${cls}`}>{title}</h3><ul className="grid gap-1 text-sm">{items.map((x, k) => <li key={k}>{x}</li>)}</ul></div>;
}
