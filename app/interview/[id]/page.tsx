import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import type { QSet, Feedback } from "@/lib/interview";
import Practice from "./Practice";

export const dynamic = "force-dynamic";

export default async function SetPage({ params }: { params: { id: string } }) {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const { data: s } = await supabase.from("interview_sets").select("id,company,round,data").eq("id", params.id).eq("user_id", user.id).maybeSingle();
  if (!s) notFound();
  const { data: tries } = await supabase.from("practice_attempts").select("question,score,feedback,created_at").eq("set_id", s.id).order("created_at", { ascending: false });
  const best: Record<string, number> = {};
  (tries || []).forEach((t) => { best[t.question] = Math.max(best[t.question] ?? 0, t.score ?? 0); });
  return <Practice lang={lang} d={dictFor(lang)} id={s.id} company={s.company} round={s.round || ""} set={s.data as QSet} best={best} last={(tries?.[0]?.feedback as Feedback) || null} />;
}
