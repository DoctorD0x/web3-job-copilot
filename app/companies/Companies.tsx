"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { ELIG_LABEL, type Elig } from "@/lib/eligibility";

export type Co = { name: string; open: number; remote: number; web3: boolean; elig: Elig[]; latest: string | null; sample: string[]; url: string };

const C = {
  vi: { title: "Công ty đang tuyển", sub: (n: number) => `${n.toLocaleString("vi-VN")} công ty có job đang mở trong hệ thống.`, search: "Tìm công ty", where: "Nhận người ở", any: "Mọi nơi", type: "Loại", all: "Tất cả", web3: "Web3", trad: "Truyền thống", remoteFirst: "Phần lớn là remote",
    open: (n: number) => `${n} job đang mở`, see: "Xem job", more: "Xem thêm" },
  en: { title: "Companies hiring", sub: (n: number) => `${n.toLocaleString("en")} companies with open jobs in the system.`, search: "Search companies", where: "Hires people in", any: "Anywhere", type: "Type", all: "All", web3: "Web3", trad: "Traditional", remoteFirst: "Mostly remote",
    open: (n: number) => `${n} open jobs`, see: "See jobs", more: "Show more" },
};

export default function Companies({ lang, list }: { lang: Lang; list: Co[] }) {
  const c = C[lang];
  const [q, setQ] = useState("");
  const [where, setWhere] = useState("");
  const [kind, setKind] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [shown, setShown] = useState(60);
  const rows = useMemo(() => list.filter((x) =>
    (!q || x.name.toLowerCase().includes(q.toLowerCase())) &&
    (!where || x.elig.includes(where as Elig)) &&
    (!kind || (kind === "web3" ? x.web3 : !x.web3)) &&
    (!remoteOnly || x.remote / x.open >= 0.5)), [list, q, where, kind, remoteOnly]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div><h1>{c.title}</h1><p className="mt-1 text-sm text-ink-soft">{c.sub(list.length)}</p></div>
      <div className="sheet flex flex-wrap items-center gap-2 p-3">
        <input className="input min-w-0 flex-1" type="search" placeholder={c.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={where} onChange={(e) => setWhere(e.target.value)} aria-label={c.where}>
          <option value="">{c.where}: {c.any}</option>
          {(["WW", "CA", "US", "EU", "VN", "APAC"] as Elig[]).map((e) => <option key={e} value={e}>{ELIG_LABEL[lang][e]}</option>)}
        </select>
        <select className="input w-auto" value={kind} onChange={(e) => setKind(e.target.value)} aria-label={c.type}>
          <option value="">{c.type}: {c.all}</option><option value="trad">{c.trad}</option><option value="web3">{c.web3}</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" className="h-4 w-4 accent-[#2B4DD8]" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} />{c.remoteFirst}</label>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {rows.slice(0, shown).map((x) => (
          <li key={x.name} className="sheet grid gap-2 p-4">
            <div className="flex items-start gap-3">
              <div aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-sm font-bold ${x.web3 ? "bg-brand-wash text-brand-deep" : "bg-paper text-ink-soft"}`}>{x.name.slice(0, 2).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base">{x.name}</h2>
                <p className="text-sm text-ink-soft">{c.open(x.open)}{x.remote ? ` · ${x.remote} remote` : ""}</p>
              </div>
              <Link href={`/jobs?q=${encodeURIComponent(x.name)}`} className="btn shrink-0 py-1.5 text-sm">{c.see}</Link>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">{x.elig.filter((e) => e !== "ONSITE").map((e) => <span key={e} className="tag">{ELIG_LABEL[lang][e]}</span>)}</div>
            <p className="truncate text-sm text-ink-mute">{x.sample.join(" · ")}</p>
          </li>
        ))}
      </ul>
      {rows.length > shown && <button className="btn justify-self-center" onClick={() => setShown((n) => n + 60)}>{c.more} ({rows.length - shown})</button>}
    </div>
  );
}
