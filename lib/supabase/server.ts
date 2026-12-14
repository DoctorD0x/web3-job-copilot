import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/env";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export function supabaseServer() {
  const store = cookies();
  return createServerClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Called from a Server Component: the middleware refreshes the session instead.
          }
        },
      },
    }
  );
}

/** One auth check per request, shared by the layout and the page. */
export const currentUser = cache(async () => {
  const { data } = await supabaseServer().auth.getUser();
  return data.user;
});

export async function requireUser() {
  const supabase = supabaseServer();
  const data = { user: await currentUser() };
  if (!data.user) throw new Response("Unauthorized", { status: 401 });
  return { supabase, user: data.user };
}
