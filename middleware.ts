import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/env";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PROTECTED = ["/dashboard", "/profile", "/jobs", "/apply", "/inbox", "/interview", "/welcome", "/companies", "/settings"];

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    }
  );
  // getSession reads the cookie (and refreshes it when expired) without a network
  // round trip on every click. Pages still verify the user with getUser.
  const { data } = await supabase.auth.getSession();
  const path = req.nextUrl.pathname;
  if (!data.session && PROTECTED.some((p) => path.startsWith(p))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|api/cron).*)"] };
