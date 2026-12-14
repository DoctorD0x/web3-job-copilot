import { getLang, dictFor } from "@/lib/i18n";
import LoginForm from "./LoginForm";

export default function LoginPage({ searchParams }: { searchParams: { next?: string; mode?: string } }) {
  const lang = getLang();
  const d = dictFor(lang);
  const next = searchParams.next?.startsWith("/") ? searchParams.next : "/dashboard";
  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="mb-5">{d.appName}</h1>
      <LoginForm lang={lang} next={next} initialMode={searchParams.mode === "signup" ? "signup" : "signin"} />
    </div>
  );
}
