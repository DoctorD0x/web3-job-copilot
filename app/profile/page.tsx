import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import { parseCV, completeness } from "@/lib/cv";
import ProfileClient from "./ProfileClient";

export default async function ProfilePage({ searchParams }: { searchParams: { wizard?: string } }) {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const { data: prof } = await supabase.from("profiles").select("cv,handle,portfolio_public").eq("id", user.id).single();
  const { data: msgs } = await supabase.from("chat_messages").select("role,content").eq("user_id", user.id).order("created_at", { ascending: true }).limit(60);
  const cv = parseCV(prof?.cv);
  return (
    <ProfileClient
      lang={lang}
      d={dictFor(lang)}
      initialCv={cv}
      initialPct={completeness(cv)}
      initialMessages={(msgs || []) as { role: "user" | "assistant"; content: string }[]}
      handle={prof?.handle || ""}
      isPublic={!!prof?.portfolio_public}
      openWizard={searchParams.wizard === "1"}
    />
  );
}
