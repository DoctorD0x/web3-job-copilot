"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function LoginForm({ d, next }: { d: Record<string, string>; next: string }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const site = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");
  const redirectTo = `${site}/auth/callback?next=${encodeURIComponent(next)}`;
  const sb = supabaseBrowser();
  return (
    <div className="sheet grid gap-3">
      <button className="btn justify-center" onClick={() => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } })}>
        {d.withGoogle}
      </button>
      <div className="caption text-center">hoặc / or</div>
      <form
        className="grid gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
          setMsg(error ? error.message : d.linkSent);
        }}
      >
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={d.emailPlaceholder} id="email" />
        <button className="btn-primary justify-center">{d.sendLink}</button>
      </form>
      {msg && <p className="text-sm text-ink-soft">{msg}</p>}
    </div>
  );
}
