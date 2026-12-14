"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function ResetPage() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="mb-5">Đặt mật khẩu mới</h1>
      <form className="sheet grid gap-3" onSubmit={async (e) => {
        e.preventDefault();
        if (pw.length < 8) return setMsg("Mật khẩu cần ít nhất 8 ký tự.");
        setBusy(true);
        const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
        setBusy(false);
        if (error) return setMsg(error.message);
        router.replace("/dashboard"); router.refresh();
      }}>
        <label className="grid gap-1"><span className="caption">Mật khẩu mới</span>
          <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
        </label>
        <button className="btn-primary justify-center" disabled={busy}>{busy ? "Đang lưu..." : "Lưu mật khẩu"}</button>
        {msg && <p className="text-sm text-bad" role="status">{msg}</p>}
      </form>
    </div>
  );
}
