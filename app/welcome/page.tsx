import { requireUser } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n";
import { parseCV, completeness } from "@/lib/cv";
import { parsePrefs } from "@/lib/prefs";
import Welcome from "./Welcome";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const { data: p } = await supabase.from("profiles").select("cv,preferences").eq("id", user.id).maybeSingle();
  const cv = parseCV(p?.cv);
  return <Welcome lang={lang} pct={completeness(cv)} roles={cv.targetRoles} prefs={parsePrefs(p?.preferences)} />;
}
