import "./globals.css";
import type { Metadata } from "next";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-700.css";
import "@fontsource/be-vietnam-pro/vietnamese-800.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/be-vietnam-pro/latin-800.css";
import Nav from "@/components/Nav";
import { getLang } from "@/lib/i18n";
import { currentUser } from "@/lib/supabase/server";


export const metadata: Metadata = {
  title: "Web3 Job Copilot",
  description: "AI copilot for Web3 job seekers: CV, job scanning, tailored applications, recruiter inbox and interview prep.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  const signedIn = !!(await currentUser());
  return (
    <html lang={lang}>
      <body>
        <Nav lang={lang} signedIn={signedIn} />
        <main className={signedIn ? "px-4 pb-16 pt-6 md:ml-60 md:px-8" : "mx-auto max-w-6xl px-4 pb-16 pt-6"}>
          <div className={signedIn ? "mx-auto max-w-5xl" : ""}>{children}</div>
        </main>
        <footer className={`flex gap-4 px-4 pb-8 text-xs text-ink-mute ${signedIn ? "md:ml-60 md:px-8" : "mx-auto max-w-6xl"}`}>
          <a href="/privacy" className="hover:text-ink">Privacy Policy</a>
          <a href="/terms" className="hover:text-ink">Terms of Service</a>
        </footer>
      </body>
    </html>
  );
}
