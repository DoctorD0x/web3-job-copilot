"use client";
import { useEffect, useState } from "react";

/** macOS ships joke voices (Bubbles, Zarvox...) that Chrome sometimes picks first. Never use them. */
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley|deranged|hysterical|pipe organ/i;
/** Most natural-sounding voices first. */
const BEST = [/natural/i, /premium/i, /enhanced/i, /siri/i, /^google/i, /samantha|ava|allison|susan|zoe|evan|nathan|tom|daniel|karen|moira|serena|aaron|nicky/i, /linh|an\b|hoaimy|namminh/i];

export function langOf(text: string): "vi-VN" | "en-US" {
  return /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(text) ? "vi-VN" : "en-US";
}

export function goodVoices(all: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice[] {
  const base = lang.slice(0, 2).toLowerCase();
  const list = all.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(base) && !NOVELTY.test(v.name));
  const rank = (v: SpeechSynthesisVoice) => { const i = BEST.findIndex((r) => r.test(v.name)); return (i < 0 ? 50 : i) + (v.lang.toLowerCase().replace("_", "-") === lang.toLowerCase() ? 0 : 5); };
  return list.sort((a, b) => rank(a) - rank(b));
}

/** Voices load asynchronously in Chrome; this hook waits for them. */
export function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => setVoices(speechSynthesis.getVoices());
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

const KEY = (lang: string) => `voice-${lang.slice(0, 2)}`;
export function savedVoice(lang: string): string | null { try { return localStorage.getItem(KEY(lang)); } catch { return null; } }
export function saveVoice(lang: string, name: string) { try { localStorage.setItem(KEY(lang), name); } catch { /* private mode */ } }

/** Speak with the user's chosen voice, or the most natural one for the text's language. */
export function speak(text: string, voices: SpeechSynthesisVoice[], lang = langOf(text)) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const list = goodVoices(voices, lang);
    const want = savedVoice(lang);
    const v = list.find((x) => x.name === want) || list[0];
    if (v) u.voice = v;
    u.rate = 0.95;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch { /* no speech support */ }
}
