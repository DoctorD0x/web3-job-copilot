import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/env";
"use client";
import { createBrowserClient } from "@supabase/ssr";

export function supabaseBrowser() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
