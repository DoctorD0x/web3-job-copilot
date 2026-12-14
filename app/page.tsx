import Link from "next/link";
import { redirect } from "next/navigation";
import { getLang, t } from "@/lib/i18n";
import { supabaseServer } from "@/lib/supabase/server";
import FitMeter from "@/components/FitMeter";

const copy = {
  vi: {
    h: "Ứng tuyển ít hơn, trúng nhiều hơn.",
    sub: "Trợ lý AI dựng CV từ kinh nghiệm thật của bạn, quét job Web3 và job truyền thống mỗi ngày, kể cả thị trường Canada, rồi chỉ ra job nào đáng nộp và vì sao.",
    sampleRole: "Partner Growth Manager",
    sampleCo: "Một sàn CEX, Hong Kong",
    why: ["Đã chạy KOL và affiliate tính theo volume", "Có mạng lưới KOL Đông Nam Á", "Có số liệu chi phí trên mỗi $1M volume"],
    gap: "Chưa có kinh nghiệm làm việc với IB",
    flow: "Một vòng ứng tuyển",
    steps: ["Trò chuyện để dựng CV và portfolio", "Quét job từ trang tuyển dụng các sàn, job board Web3 và job board Canada", "Viết CV và thư riêng cho job bạn chọn", "Dán tin nhắn nhà tuyển dụng để được giải thích và soạn trả lời", "Luyện phỏng vấn với bộ câu hỏi lấy từ JD"],
  },
  en: {
    h: "Apply to fewer jobs. Land more of them.",
    sub: "An AI copilot that builds your CV from your real experience, scans Web3 and traditional jobs every day, Canada included, and tells you which ones are worth applying to, and why.",
    sampleRole: "Partner Growth Manager",
    sampleCo: "A CEX, Hong Kong",
    why: ["Ran KOL and affiliate programs measured by volume", "Has a Southeast Asia KOL network", "Can show cost per $1M volume"],
    gap: "No direct IB experience yet",
    flow: "One application cycle",
    steps: ["Chat to build your CV and portfolio", "Scan exchange career pages, Web3 boards and Canadian job boards", "Tailor a CV and letter for the job you pick", "Paste recruiter messages to get them explained and answered", "Practise interviews with questions drawn from the JD"],
  },
};

export default async function Home() {
  const { data } = await supabaseServer().auth.getUser();
  if (data.user) redirect("/dashboard");
  const lang = getLang();
  const c = copy[lang];
  return (
    <div className="grid gap-14 py-6 md:py-12">
      <section className="grid items-center gap-10 md:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="max-w-xl text-4xl font-extrabold leading-[1.08] md:text-[3.4rem]">{c.h}</h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">{c.sub}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="btn-primary px-5 py-3 text-base">{t(lang, "getStarted")}</Link>
          </div>
        </div>
        <article className="sheet shadow-[0_1px_0_#E2E5EB,0_18px_40px_-24px_rgba(22,26,35,0.35)]" aria-label="Example match">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">{c.sampleRole}</h2>
              <p className="text-sm text-ink-soft">{c.sampleCo}</p>
            </div>
            <FitMeter score={82} />
          </div>
          <ul className="mt-5 grid gap-2 text-sm">
            {c.why.map((w) => (
              <li key={w} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-good" />{w}</li>
            ))}
            <li className="flex gap-2 text-warn"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />{c.gap}</li>
          </ul>
          <div className="mt-5 flex gap-2 border-t border-line pt-4">
            <span className="btn-primary pointer-events-none">{t(lang, "writeCv")}</span>
            <span className="btn pointer-events-none">{t(lang, "openJob")}</span>
          </div>
        </article>
      </section>

      <section>
        <h2 className="mb-4">{c.flow}</h2>
        <ol className="grid gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-5">
          {c.steps.map((s, i) => (
            <li key={s} className="bg-panel p-4">
              <span className="num text-sm font-bold text-brand">{i + 1}</span>
              <p className="mt-2 text-sm leading-snug">{s}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
