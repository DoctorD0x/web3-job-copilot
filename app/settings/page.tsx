import { requireUser } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n";
import { parsePrefs } from "@/lib/prefs";
import { LIMITS, used, type Kind } from "@/lib/usage";
import Settings from "./Settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const { data: p } = await supabase.from("profiles").select("preferences").eq("id", user.id).maybeSingle();
  const kinds = Object.keys(LIMITS) as Kind[];
  const counts = await Promise.all(kinds.map((k) => used(supabase, user.id, k)));
  const usage = kinds.map((k, i) => ({ kind: k, used: counts.at(i) ?? 0, limit: LIMITS[k].perMonth }));
  return <Settings lang={lang} email={user.email || ""} alerts={parsePrefs(p?.preferences).alerts} usage={usage} />;
}
