import { getLang, dictFor } from "@/lib/i18n";
import LoginForm from "./LoginForm";

export default function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  const d = dictFor(getLang());
  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="mb-5">{d.login}</h1>
      <LoginForm d={d} next={searchParams.next || "/dashboard"} />
    </div>
  );
}
