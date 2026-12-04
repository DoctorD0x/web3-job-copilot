import { requireUser } from "@/lib/supabase/server";
import { getLang, dictFor } from "@/lib/i18n";
import InboxClient, { type Item } from "./InboxClient";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const { data } = await supabase.from("inbox_messages").select("id,sender,channel,body,analysis,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  return <InboxClient lang={lang} d={dictFor(lang)} initial={(data || []) as Item[]} />;
}
