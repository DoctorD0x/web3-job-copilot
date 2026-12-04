"use client";
import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export default function LangToggle({ lang }: { lang: Lang }) {
  const router = useRouter();
  const set = async (l: Lang) => {
    if (l === lang) return;
    await fetch("/api/lang", { method: "POST", body: JSON.stringify({ lang: l }) });
    router.refresh();
  };
  return (
    <div role="group" aria-label="Language" className="inline-flex rounded-lg border border-line bg-panel p-0.5 text-xs font-semibold">
      {(["vi", "en"] as Lang[]).map((l) => (
        <button key={l} onClick={() => set(l)} aria-pressed={l === lang} className={`rounded-md px-2 py-1 ${l === lang ? "bg-ink text-white" : "text-ink-soft"}`}>
          {l === "vi" ? "VI" : "EN"}
        </button>
      ))}
    </div>
  );
}
