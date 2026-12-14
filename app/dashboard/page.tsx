import Link from "next/link";
import { redirect } from "next/navigation";
import { parsePrefs } from "@/lib/prefs";
import { requireUser } from "@/lib/supabase/server";
import { getLang, t } from "@/lib/i18n";
import { parseCV, completeness } from "@/lib/cv";
import FitMeter from "@/components/FitMeter";

export const dynamic = "force-dynamic";

const C = {
  vi: {
    hi: (n?: string) => (n ? `Chào ${n.split(" ").slice(-1)[0]}` : "Chào bạn"),
    strong: "Job hợp từ 75 điểm", saved: "Đang theo dõi", apps: "Hồ sơ đã viết", interviews: "Buổi phỏng vấn sắp tới",
    next: "Việc nên làm tiếp", top: "Job hợp nhất tuần này", seeAll: "Xem tất cả",
    doCv: (p: number) => `CV mới hoàn thiện ${p}%. Trò chuyện thêm với AI để bổ sung số liệu.`,
    doPrefs: "Chọn loại job và thị trường (ví dụ Canada) để bot quét đúng chỗ.",
    doScore: "Chấm điểm các job mới quét được.", doApply: (n: number) => `Bạn có ${n} job từ 75 điểm chưa viết hồ sơ.`,
    doInterview: "Tạo bộ câu hỏi cho buổi phỏng vấn sắp tới.", doDrafts: (n: number) => `${n} hồ sơ đã viết xong nhưng chưa đánh dấu đã nộp.`, doNew: (n: number) => `${n} job mới được chấm điểm từ hôm qua.`, review: "Xem hồ sơ", allGood: "Mọi thứ đã sẵn sàng. Bot sẽ quét job mới vào sáng mai.",
  },
  en: {
    hi: (n?: string) => (n ? `Hi ${n.split(" ")[0]}` : "Hi there"),
    strong: "Jobs scoring 75+", saved: "Tracking", apps: "Applications written", interviews: "Upcoming interviews",
    next: "What to do next", top: "Best matches this week", seeAll: "See all",
    doCv: (p: number) => `Your CV is ${p}% complete. Chat with the AI to add numbers.`,
    doPrefs: "Pick job types and markets (for example Canada) so the scanner looks in the right place.",
    doScore: "Score the jobs found since your last visit.", doApply: (n: number) => `You have ${n} jobs scoring 75+ without an application yet.`,
    doInterview: "Create a question set for your next interview.", doDrafts: (n: number) => `${n} applications are written but not marked as sent.`, doNew: (n: number) => `${n} jobs were scored since yesterday.`, review: "Review", allGood: "You're all set. The scanner finds new jobs every morning.",
  },
};

export default async function Dashboard() {
  const { supabase, user } = await requireUser();
  const lang = getLang();
  const c = C[lang];
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const [{ data: prof }, { data: matches }, { count: appCount }, { data: upcoming }] = await Promise.all([
    supabase.from("profiles").select("cv,preferences").eq("id", user.id).single(),
    supabase.from("job_matches").select("job_id,score,status,verdict,created_at,jobs(title,company,location,category)").eq("user_id", user.id).gte("score", 0).order("score", { ascending: false }).limit(300),
    supabase.from("applications").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    
    supabase.from("applications").select("id,company,title,interview_at").eq("user_id", user.id).gte("interview_at", new Date().toISOString()).order("interview_at").limit(3),
  ]);
  const cv = parseCV(prof?.cv);
  const pct = completeness(cv);
  // New users go through the 3-step onboarding first.
  if (!parsePrefs(prof?.preferences).onboarded && pct < 30) redirect("/welcome");
  type M = { job_id: string; score: number; status: string; verdict: string | null; created_at: string; jobs: { title: string; company: string; location: string | null; category: string } | null };
  const ms = (matches || []) as unknown as M[];
  const strong = ms.filter((m) => m.score >= 75 && m.status !== "hidden");
  const strongNew = strong.filter((m) => m.status === "new");
  const top = ms.filter((m) => m.created_at >= weekAgo && ["new", "saved"].includes(m.status)).slice(0, 5);
  const hasPrefs = prof?.preferences && Object.keys(prof.preferences as object).length > 0;
  const { count: drafts } = await supabase.from("applications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "draft");
  const dayAgo = new Date(Date.now() - 864e5).toISOString();
  const fresh = ms.filter((m) => m.created_at >= dayAgo && m.status === "new").length;

  const steps: { text: string; href: string; cta: string }[] = [];
  if (pct < 80) steps.push({ text: c.doCv(pct), href: "/profile", cta: t(lang, "navProfile") });
  if (!hasPrefs) steps.push({ text: c.doPrefs, href: "/jobs", cta: t(lang, "navJobs") });
  if (pct >= 30 && ms.length === 0) steps.push({ text: c.doScore, href: "/jobs", cta: t(lang, "scanNow") });
  if (fresh) steps.push({ text: c.doNew(fresh), href: "/jobs", cta: t(lang, "navJobs") });
  if (strongNew.length) steps.push({ text: c.doApply(strongNew.length), href: "/jobs", cta: t(lang, "writeCv") });
  if (drafts) steps.push({ text: c.doDrafts(drafts), href: "/apply", cta: c.review });
  if (upcoming?.length) steps.push({ text: c.doInterview, href: "/interview", cta: t(lang, "navInterview") });

  const stats = [
    { label: c.strong, value: strong.length },
    { label: c.saved, value: ms.filter((m) => m.status === "saved").length },
    { label: c.apps, value: appCount || 0 },
    { label: c.interviews, value: upcoming?.length || 0 },
  ];

  return (
    <div className="grid gap-8">
      <div>
        <h1>{c.hi(cv.name)}</h1>
        <p className="mt-1 text-ink-soft">{t(lang, "completeness")}: <b className="num text-ink">{pct}%</b></p>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-panel p-4">
            <dt className="text-sm text-ink-soft">{s.label}</dt>
            <dd className="num mt-1 text-3xl font-extrabold">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2>{c.top}</h2>
            <Link href="/jobs" className="text-sm font-medium text-brand hover:text-brand-deep">{c.seeAll}</Link>
          </div>
          {top.length === 0 ? <p className="sheet text-ink-soft">{t(lang, "noJobs")}</p> : (
            <ul className="sheet divide-y divide-line p-0">
              {top.map((m) => (
                <li key={m.job_id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{m.jobs?.title}</p>
                    <p className="truncate text-sm text-ink-soft">{m.jobs?.company}{m.jobs?.location ? `, ${m.jobs.location}` : ""}</p>
                  </div>
                  <FitMeter score={m.score} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-3">{c.next}</h2>
          <ol className="grid gap-2">
            {(steps.length ? steps : [{ text: c.allGood, href: "", cta: "" }]).map((s, i) => (
              <li key={i} className="sheet flex items-start gap-3 p-4">
                <span className="num mt-0.5 text-sm font-bold text-brand">{i + 1}</span>
                <div className="grid gap-2">
                  <p className="text-[15px]">{s.text}</p>
                  {s.href && <Link href={s.href} className="btn w-fit">{s.cta}</Link>}
                </div>
              </li>
            ))}
          </ol>
          {upcoming && upcoming.length > 0 && (
            <ul className="mt-4 grid gap-2 text-sm">
              {upcoming.map((u) => (
                <li key={u.id} className="flex justify-between gap-3 border-b border-line pb-2">
                  <span>{u.title}, {u.company}</span>
                  <span className="num text-ink-soft">{new Date(u.interview_at!).toLocaleString(lang === "vi" ? "vi-VN" : "en-CA", { dateStyle: "medium", timeStyle: "short" })}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
