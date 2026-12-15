import Link from "next/link";
import { redirect } from "next/navigation";
import { getLang } from "@/lib/i18n";
import { currentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import FitMeter from "@/components/FitMeter";
import { fetchAll } from "@/lib/fetch-all";

export const dynamic = "force-dynamic";

const copy = {
  vi: {
    eyebrow: "Trợ lý AI tìm việc, cho mọi thị trường",
    h: "Tìm đúng job. Nộp hồ sơ trong 5 phút.",
    sub: "Job Copilot quét job mỗi ngày ở Canada, Mỹ, châu Âu, Việt Nam và remote toàn cầu, chấm độ hợp với CV thật của bạn, rồi viết sẵn CV riêng và thư xin việc cho job bạn chọn.",
    cta: "Bắt đầu miễn phí", cta2: "Đã có tài khoản",
    stats: { jobs: "job đang mở", companies: "công ty", sources: "nguồn job", users: "người dùng" },
    statsNote: "Số liệu lấy trực tiếp từ hệ thống, cập nhật mỗi ngày.",
    sampleRole: "Business Development Manager", sampleCo: "Fintech · Toronto · Ở Canada",
    why: ["3 năm bán hàng B2B, vượt 135% chỉ tiêu", "Đã quản lý danh mục 60 tỷ đồng", "Tiếng Anh IELTS 7.0"], gap: "Chưa có giấy phép lao động Canada",
    howT: "3 bước, không cần viết lại CV từ đầu",
    how: [["Tải CV cũ lên", "AI đọc và điền sẵn hồ sơ trong khoảng 30 giây. Chưa có CV thì trả lời 13 câu hỏi."], ["Xem job đã chấm điểm", "Mỗi job ghi rõ bạn apply được không, vì sao hợp, còn thiếu gì."], ["Bấm một lần để có hồ sơ", "CV riêng và thư xin việc viết theo JD, in ra PDF, kèm bộ câu hỏi phỏng vấn."]],
    baT: "Cùng một kinh nghiệm, viết lại theo JD",
    before: "CV gốc", after: "CV AI viết cho job Business Development",
    b1: "Phụ trách chăm sóc khách hàng cá nhân và bán các sản phẩm của ngân hàng.",
    a1: "Vượt 135% chỉ tiêu doanh số năm 2024 nhờ mở mới 320 khách hàng, đứng top 3 chi nhánh quý 2.",
    b2: "Phối hợp với các phòng ban khác.",
    a2: "Bán chéo cùng khối doanh nghiệp, đưa về 14 hợp đồng mới, đúng kỹ năng xây đối tác mà JD yêu cầu.",
    baNote: "Ví dụ minh họa. AI chỉ dùng số liệu có trong CV của bạn, không tự bịa.",
    moreT: "Sau khi nộp, AI vẫn đi cùng bạn",
    more: [["Kiểm tra tin nhắn nhà tuyển dụng", "Dịch, chấm độ tin cậy, kiểm tra link lạ và gợi ý cách trả lời."], ["Luyện phỏng vấn", "Bộ câu hỏi theo đúng JD, trả lời bằng giọng nói, AI chấm điểm và viết lại câu trả lời."], ["Job Alert mỗi sáng", "Email báo job mới hợp với bạn, không phải tự vào tìm."]],
    markets: "Canada · Mỹ · Châu Âu · Việt Nam · Châu Á · Remote toàn cầu · Web3 và ngành truyền thống",
  },
  en: {
    eyebrow: "AI job search copilot for every market",
    h: "Find the right job. Apply in 5 minutes.",
    sub: "Job Copilot scans jobs every day across Canada, the US, Europe, Vietnam and worldwide remote, scores each one against your real CV, then writes a tailored CV and cover letter for the jobs you pick.",
    cta: "Start free", cta2: "I have an account",
    stats: { jobs: "open jobs", companies: "companies", sources: "job sources", users: "users" },
    statsNote: "Live numbers from the system, updated daily.",
    sampleRole: "Business Development Manager", sampleCo: "Fintech · Toronto · In Canada",
    why: ["3 years of B2B sales, 135% of target", "Managed a VND 60bn portfolio", "IELTS 7.0 English"], gap: "No Canadian work permit yet",
    howT: "3 steps, no rewriting your CV from scratch",
    how: [["Upload your old CV", "The AI reads it and fills in your profile in about 30 seconds. No CV? Answer 13 questions."], ["See jobs already scored", "Each job says whether you can apply, why it fits and what's missing."], ["One click for an application", "A tailored CV and cover letter written to the JD, printable to PDF, plus interview questions."]],
    baT: "The same experience, rewritten for the JD",
    before: "Original CV", after: "AI version for a Business Development job",
    b1: "Responsible for serving retail clients and selling bank products.",
    a1: "Hit 135% of the 2024 sales target by opening 320 new clients; top 3 in branch in Q2.",
    b2: "Worked with other departments.",
    a2: "Cross-sold with the corporate team for 14 new contracts, the partnership skill the JD asks for.",
    baNote: "Illustrative example. The AI only uses facts from your CV.",
    moreT: "After you apply, the AI stays with you",
    more: [["Check recruiter messages", "Translate, rate trustworthiness, check odd links and draft replies."], ["Practise interviews", "Questions from the exact JD, answer by voice, get a score and a rewrite."], ["Job Alert every morning", "An email with new jobs that fit you, no searching needed."]],
    markets: "Canada · United States · Europe · Vietnam · Asia · Worldwide remote · Web3 and traditional industries",
  },
};

async function liveStats() {
  try {
    const db = supabaseAdmin();
    const [{ count: jobs }, rows, { count: users }] = await Promise.all([
      db.from("jobs").select("id", { count: "exact", head: true }).eq("active", true),
      fetchAll<{ company: string; source: string }>((a, b) => db.from("jobs").select("company,source").eq("active", true).order("id").range(a, b), 20000),
      db.from("profiles").select("id", { count: "exact", head: true }),
    ]);
    const companies = new Set(rows.map((r) => r.company.toLowerCase()).filter((c) => c && c !== "unknown")).size;
    const sources = new Set(rows.map((r) => r.source.replace(/^ats:/, "").split(/[: ]/)[0])).size;
    return { jobs: jobs || 0, companies, sources, users: users || 0 };
  } catch { return null; }
}

export default async function Home() {
  if (await currentUser()) redirect("/dashboard");
  const lang = getLang();
  const c = copy[lang];
  const s = await liveStats();
  const fmt = (n: number) => n.toLocaleString(lang === "vi" ? "vi-VN" : "en-CA");
  return (
    <div className="grid gap-16 py-6 md:py-12">
      <section className="grid items-center gap-10 md:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="caption text-brand">{c.eyebrow}</p>
          <h1 className="mt-3 max-w-xl text-4xl font-extrabold leading-[1.08] md:text-[3.4rem]">{c.h}</h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">{c.sub}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="btn-primary px-5 py-3 text-base">{c.cta}</Link>
            <Link href="/login" className="btn px-5 py-3 text-base">{c.cta2}</Link>
          </div>
          <p className="mt-5 text-sm text-ink-mute">{c.markets}</p>
        </div>
        <article className="sheet shadow-[0_1px_0_#E2E5EB,0_18px_40px_-24px_rgba(22,26,35,0.35)]" aria-label="Example match">
          <div className="flex items-start justify-between gap-4">
            <div><h2 className="text-lg font-bold">{c.sampleRole}</h2><p className="text-sm text-ink-soft">{c.sampleCo}</p></div>
            <FitMeter score={78} />
          </div>
          <ul className="mt-5 grid gap-2 text-sm">
            {c.why.map((w) => <li key={w} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-good" />{w}</li>)}
            <li className="flex gap-2 text-warn"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />{c.gap}</li>
          </ul>
        </article>
      </section>

      {s && s.jobs > 0 && (
        <section aria-label="Stats">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-4">
            {([["jobs", s.jobs], ["companies", s.companies], ["sources", s.sources], ["users", s.users]] as const).map(([k, v]) => (
              <div key={k} className="bg-panel p-5"><dt className="text-sm text-ink-soft">{c.stats[k]}</dt><dd className="num mt-1 text-3xl font-extrabold">{fmt(v)}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-ink-mute">{c.statsNote}</p>
        </section>
      )}

      <section>
        <h2 className="mb-4">{c.howT}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {c.how.map(([t, d], i) => (
            <li key={t} className="sheet"><span className="num text-sm font-bold text-brand">{i + 1}</span><h3 className="mt-2 text-base">{t}</h3><p className="mt-1 text-sm text-ink-soft">{d}</p></li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-4">{c.baT}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="sheet bg-paper"><p className="caption mb-3">{c.before}</p><ul className="grid gap-2 text-sm text-ink-soft"><li>• {c.b1}</li><li>• {c.b2}</li></ul></div>
          <div className="sheet border-brand/40"><p className="caption mb-3 text-brand">{c.after}</p><ul className="grid gap-2 text-sm"><li>• {c.a1}</li><li>• {c.a2}</li></ul></div>
        </div>
        <p className="mt-2 text-xs text-ink-mute">{c.baNote}</p>
      </section>

      <section>
        <h2 className="mb-4">{c.moreT}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {c.more.map(([t, d]) => <div key={t} className="sheet"><h3 className="text-base">{t}</h3><p className="mt-1 text-sm text-ink-soft">{d}</p></div>)}
        </div>
        <div className="mt-8"><Link href="/login?mode=signup" className="btn-primary px-5 py-3 text-base">{c.cta}</Link></div>
      </section>
    </div>
  );
}
