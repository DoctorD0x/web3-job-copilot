import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import { parseCV } from "@/lib/cv";
import type { Analysis } from "@/lib/generate";
import AppView from "./AppView";

export const dynamic = "force-dynamic";

export default async function AppPage({ params }: { params: { id: string } }) {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const { data: a } = await supabase.from("applications").select("*").eq("id", params.id).eq("user_id", user.id).maybeSingle();
  if (!a) notFound();
  let url: string | null = null;
  if (a.job_id) { const { data: j } = await supabase.from("jobs").select("url").eq("id", a.job_id).maybeSingle(); url = j?.url || null; }
  return <AppView lang={lang} d={dictFor(lang)} app={{ id: a.id, company: a.company, title: a.title, status: a.status, interview_at: a.interview_at, notes: a.notes || "", cover_letter: a.cover_letter || "", analysis: a.analysis as Analysis, cv: parseCV(a.cv), url }} />;
}
