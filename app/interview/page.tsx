import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import CreateSet from "./CreateSet";

export const dynamic = "force-dynamic";

export default async function InterviewPage({ searchParams }: { searchParams: { app?: string } }) {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const d = dictFor(lang);
  const [{ data: apps }, { data: sets }] = await Promise.all([
    supabase.from("applications").select("id,company,title").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("interview_sets").select("id,company,round,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <div className="grid gap-6">
      <div><h1>{d.navInterview}</h1><p className="mt-1 text-ink-soft">{d.interviewIntro}</p></div>
      {apps && apps.length > 0 ? <CreateSet d={d} lang={lang} apps={apps} preselect={searchParams.app} /> : (
        <p className="sheet text-ink-soft">{lang === "vi" ? "Bạn cần một hồ sơ ứng tuyển trước. " : "Create an application first. "}<Link className="font-medium text-brand" href="/apply">{d.navApply}</Link></p>
      )}
      {sets && sets.length > 0 && (
        <ul className="sheet divide-y divide-line p-0">
          {sets.map((s) => (
            <li key={s.id}><Link href={`/interview/${s.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-paper">
              <span><span className="block font-semibold">{s.company}</span><span className="block text-sm text-ink-soft">{s.round}</span></span>
              <span className="num text-sm text-ink-mute">{new Date(s.created_at).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-CA")}</span>
            </Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
