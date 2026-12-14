import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import ApplyStart from "./ApplyStart";

export const dynamic = "force-dynamic";

const STATUS = { vi: { generating: "AI đang viết...", failed: "Lỗi, thử lại", draft: "Nháp", applied: "Đã nộp", interview: "Phỏng vấn", offer: "Có offer", rejected: "Trượt" }, en: { generating: "AI writing...", failed: "Failed, retry", draft: "Draft", applied: "Applied", interview: "Interview", offer: "Offer", rejected: "Rejected" } };

export default async function ApplyPage({ searchParams }: { searchParams: { job?: string } }) {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const d = dictFor(lang);
  const { data: apps } = await supabase.from("applications").select("id,company,title,status,created_at,interview_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
  let job: { id: string; company: string; title: string } | null = null;
  if (searchParams.job) {
    const { data } = await supabase.from("jobs").select("id,company,title").eq("id", searchParams.job).maybeSingle();
    job = data;
  }
  return (
    <div className="grid gap-6">
      <h1>{d.navApply}</h1>
      <ApplyStart d={d} lang={lang} job={job} />
      {apps && apps.length > 0 && (
        <ul className="sheet divide-y divide-line p-0">
          {apps.map((a) => (
            <li key={a.id}>
              <Link href={`/apply/${a.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-paper">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{a.title}</span>
                  <span className="block truncate text-sm text-ink-soft">{a.company}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3 text-sm">
                  <span className="tag">{STATUS[lang][a.status as keyof (typeof STATUS)["vi"]] || a.status}</span>
                  <span className="num text-ink-mute">{new Date(a.created_at).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-CA")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
