import Link from "next/link";
import { t, type Lang } from "@/lib/i18n";
import LangToggle from "./LangToggle";
import NavLinks from "./NavLinks";

export default function Nav({ lang, signedIn }: { lang: Lang; signedIn: boolean }) {
  const items: [string, string][] = [
    ["/dashboard", t(lang, "navDashboard")],
    ["/profile", t(lang, "navProfile")],
    ["/jobs", t(lang, "navJobs")],
    ["/companies", lang === "vi" ? "Công ty" : "Companies"],
    ["/apply", t(lang, "navApply")],
    ["/inbox", t(lang, "navInbox")],
    ["/interview", t(lang, "navInterview")],
    ["/settings", lang === "vi" ? "Cài đặt" : "Settings"],
  ];
  const logo = (
    <Link href={signedIn ? "/dashboard" : "/"} className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight">
      <span aria-hidden className="grid h-7 w-7 place-items-center rounded-md bg-ink text-xs font-bold text-white">W3</span>
      Job Copilot
    </Link>
  );
  if (!signedIn) {
    return (
      <header className="no-print border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          {logo}
          <div className="ml-auto flex items-center gap-2">
            <LangToggle lang={lang} />
            <Link href="/login" className="btn-primary">{t(lang, "login")}</Link>
          </div>
        </div>
      </header>
    );
  }
  return (
    <>
      <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-panel px-4 py-5 md:flex">
        {logo}
        <NavLinks items={items} vertical />
        <div className="mt-auto flex items-center justify-between gap-2">
          <LangToggle lang={lang} />
          <form action="/auth/logout" method="post"><button className="text-sm text-ink-soft hover:text-ink">{t(lang, "logout")}</button></form>
        </div>
      </aside>
      <header className="no-print sticky top-0 z-20 border-b border-line bg-panel md:hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          {logo}
          <div className="ml-auto"><LangToggle lang={lang} /></div>
        </div>
        <NavLinks items={items} />
      </header>
    </>
  );
}
