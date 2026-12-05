import { SUPABASE_URL } from "@/lib/supabase/env";
import { createClient } from "@supabase/supabase-js";

// Service-role client: server only (cron scanner). Never import from client code.
export function supabaseAdmin() {
  return createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}
