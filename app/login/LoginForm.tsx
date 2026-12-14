"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Lang } from "@/lib/i18n";

const C = {
  vi: {
    signin: "Đăng nhập", signup: "Tạo tài khoản", google: "Tiếp tục với Google", or: "hoặc dùng email",
    email: "Email", password: "Mật khẩu", password2: "Nhập lại mật khẩu", name: "Họ và tên",
    forgot: "Quên mật khẩu?", resetSent: "Đã gửi email đặt lại mật khẩu. Mở hộp thư để làm tiếp.", needEmail: "Nhập email trước, rồi bấm Quên mật khẩu.",
    working: "Đang xử lý...", mismatch: "Hai mật khẩu chưa khớp.", short: "Mật khẩu cần ít nhất 8 ký tự.",
    confirm: "Đã tạo tài khoản. Supabase đang bật xác nhận email, nên bạn mở hộp thư bấm link xác nhận một lần rồi đăng nhập.",
    noAccount: "Chưa có tài khoản?", haveAccount: "Đã có tài khoản?",
    errs: {
      "Invalid login credentials": "Email hoặc mật khẩu chưa đúng.",
      "User already registered": "Email này đã có tài khoản. Chuyển sang Đăng nhập nhé.",
      "Email not confirmed": "Email chưa được xác nhận. Mở hộp thư bấm link xác nhận, hoặc nhờ quản trị tắt bước xác nhận email.",
      "Unsupported provider: provider is not enabled": "Đăng nhập Google chưa được bật trong Supabase. Tạm thời dùng email và mật khẩu.",
    } as Record<string, string>,
  },
  en: {
    signin: "Log in", signup: "Create account", google: "Continue with Google", or: "or use email",
    email: "Email", password: "Password", password2: "Repeat password", name: "Full name",
    forgot: "Forgot password?", resetSent: "Password reset email sent. Check your inbox.", needEmail: "Type your email first, then click Forgot password.",
    working: "Working...", mismatch: "Passwords don't match.", short: "Password needs at least 8 characters.",
    confirm: "Account created. Email confirmation is on, so click the link in your inbox once, then log in.",
    noAccount: "No account yet?", haveAccount: "Already have an account?",
    errs: {
      "Invalid login credentials": "Wrong email or password.",
      "User already registered": "This email already has an account. Switch to Log in.",
      "Email not confirmed": "Email not confirmed yet. Click the link in your inbox.",
      "Unsupported provider: provider is not enabled": "Google sign-in isn't enabled in Supabase yet. Use email and password for now.",
    } as Record<string, string>,
  },
};

export default function LoginForm({ lang, next, initialMode = "signin" }: { lang: Lang; next: string; initialMode?: "signin" | "signup" }) {
  const c = C[lang];
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState<"" | "email" | "google" | "reset">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const sb = supabaseBrowser();
  // Show the Google button only when the provider is switched on in Supabase.
  // Hidden only when Supabase clearly says Google is off; any doubt keeps the button.
  const [googleOn, setGoogleOn] = useState(true);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.external && j.external.google === false) setGoogleOn(false); })
      .catch(() => {});
  }, []);
  const site = typeof window !== "undefined" ? window.location.origin : "";
  const cb = (to: string) => `${site}/auth/callback?next=${encodeURIComponent(to)}`;
  const nice = (m: string) => c.errs[m] || m;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (mode === "signup") {
      if (pw.length < 8) return setMsg({ ok: false, text: c.short });
      if (pw !== pw2) return setMsg({ ok: false, text: c.mismatch });
    }
    setBusy("email");
    if (mode === "signin") {
      const { error } = await sb.auth.signInWithPassword({ email, password: pw });
      if (error) { setBusy(""); return setMsg({ ok: false, text: nice(error.message) }); }
    } else {
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: cb(next), data: { full_name: name } } });
      if (error) { setBusy(""); return setMsg({ ok: false, text: nice(error.message) }); }
      if (!data.session) { setBusy(""); setMode("signin"); return setMsg({ ok: true, text: c.confirm }); }
    }
    router.replace(next);
    router.refresh();
  }

  async function google() {
    setMsg(null); setBusy("google");
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: cb(next) } });
    if (error) { setBusy(""); setMsg({ ok: false, text: nice(error.message) }); }
  }

  async function forgot() {
    setMsg(null);
    if (!email) return setMsg({ ok: false, text: c.needEmail });
    setBusy("reset");
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: cb("/auth/reset") });
    setBusy("");
    setMsg(error ? { ok: false, text: nice(error.message) } : { ok: true, text: c.resetSent });
  }

  return (
    <div className="sheet grid gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-paper p-1 text-sm" role="tablist">
        {(["signin", "signup"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMsg(null); }}
            className={`rounded-md py-2 font-semibold ${mode === m ? "bg-panel text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}>
            {m === "signin" ? c.signin : c.signup}
          </button>
        ))}
      </div>

      {googleOn && <>
      <button type="button" className="btn justify-center py-2.5" onClick={google} disabled={!!busy}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        {busy === "google" ? c.working : c.google}
      </button>

      <div className="flex items-center gap-3 text-xs text-ink-mute"><span className="h-px flex-1 bg-line" />{c.or}<span className="h-px flex-1 bg-line" /></div>
      </>}

      <form className="grid gap-3" onSubmit={submit}>
        {mode === "signup" && (
          <label className="grid gap-1"><span className="caption">{c.name}</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label className="grid gap-1"><span className="caption">{c.email}</span>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" id="email" />
        </label>
        <label className="grid gap-1"><span className="caption">{c.password}</span>
          <input className="input" type="password" required minLength={mode === "signup" ? 8 : 1} value={pw} onChange={(e) => setPw(e.target.value)}
            autoComplete={mode === "signin" ? "current-password" : "new-password"} id="password" />
        </label>
        {mode === "signup" && (
          <label className="grid gap-1"><span className="caption">{c.password2}</span>
            <input className="input" type="password" required value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
          </label>
        )}
        <button className="btn-primary justify-center py-2.5" disabled={!!busy}>{busy === "email" ? c.working : mode === "signin" ? c.signin : c.signup}</button>
        {mode === "signin" && (
          <button type="button" className="justify-self-start text-sm text-brand hover:underline" onClick={forgot} disabled={!!busy}>{busy === "reset" ? c.working : c.forgot}</button>
        )}
      </form>

      {msg && <p className={`text-sm ${msg.ok ? "text-good" : "text-bad"}`} role="status">{msg.text}</p>}

      <p className="text-center text-sm text-ink-soft">
        {mode === "signin" ? c.noAccount : c.haveAccount}{" "}
        <button className="font-semibold text-brand hover:underline" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }}>
          {mode === "signin" ? c.signup : c.signin}
        </button>
      </p>
    </div>
  );
}
