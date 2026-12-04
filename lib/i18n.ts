import { cookies } from "next/headers";

export type Lang = "vi" | "en";

const dict = {
  appName: { vi: "Web3 Job Copilot", en: "Web3 Job Copilot" },
  tagline: {
    vi: "Trợ lý AI tìm việc Web3 và truyền thống: dựng CV và portfolio, quét job, viết CV và thư riêng cho từng job, xử lý tin nhà tuyển dụng, luyện phỏng vấn.",
    en: "Your AI copilot for Web3 and traditional jobs: build your CV and portfolio, scan jobs, tailor a CV and cover letter for each one, handle recruiter messages and practise interviews.",
  },
  getStarted: { vi: "Bắt đầu miễn phí", en: "Get started free" },
  login: { vi: "Đăng nhập", en: "Log in" },
  logout: { vi: "Đăng xuất", en: "Log out" },
  emailPlaceholder: { vi: "Email của bạn", en: "Your email" },
  sendLink: { vi: "Gửi link đăng nhập", en: "Send login link" },
  linkSent: { vi: "Đã gửi link. Mở email để đăng nhập.", en: "Link sent. Check your email to log in." },
  withGoogle: { vi: "Đăng nhập bằng Google", en: "Continue with Google" },
  navDashboard: { vi: "Tổng quan", en: "Dashboard" },
  navProfile: { vi: "CV & Portfolio", en: "CV & Portfolio" },
  navJobs: { vi: "Job phù hợp", en: "Matched jobs" },
  navApply: { vi: "Hồ sơ ứng tuyển", en: "Applications" },
  navInbox: { vi: "Hộp tin NTD", en: "Recruiter inbox" },
  navInterview: { vi: "Phỏng vấn", en: "Interviews" },
  f1: { vi: "Trò chuyện với AI để dựng CV và portfolio từ kinh nghiệm thật của bạn", en: "Chat with an AI agent to build your CV and portfolio from your real experience" },
  f2: { vi: "Quét job Web3 và job truyền thống (tập trung Canada), chấm mức phù hợp", en: "Scan Web3 and traditional jobs (Canada first), scored for fit" },
  f3: { vi: "Viết CV và cover letter riêng cho từng job, chỉ dùng số liệu thật", en: "Tailor a CV and cover letter for each job, using only your real numbers" },
  f4: { vi: "Dán tin nhắn nhà tuyển dụng: dịch, giải thích, kiểm tra uy tín, soạn trả lời", en: "Paste a recruiter message: translate, explain, check legitimacy, draft replies" },
  f5: { vi: "Bộ câu hỏi theo JD và luyện trả lời có chấm điểm", en: "JD-based question sets and scored answer practice" },
  chatPlaceholder: { vi: "Kể về kinh nghiệm của bạn, hoặc dán CV cũ vào đây...", en: "Tell me about your experience, or paste your old CV here..." },
  send: { vi: "Gửi", en: "Send" },
  thinking: { vi: "Đang suy nghĩ...", en: "Thinking..." },
  cvPreview: { vi: "CV hiện tại", en: "Current CV" },
  completeness: { vi: "Độ hoàn thiện", en: "Completeness" },
  publicPortfolio: { vi: "Công khai portfolio", en: "Make portfolio public" },
  viewPortfolio: { vi: "Xem portfolio", en: "View portfolio" },
  handle: { vi: "Đường dẫn portfolio", en: "Portfolio handle" },
  save: { vi: "Lưu", en: "Save" },
  saved: { vi: "Đã lưu", en: "Saved" },
  scanNow: { vi: "Chấm điểm job mới", en: "Score new jobs" },
  scanning: { vi: "Đang chấm điểm...", en: "Scoring..." },
  noJobs: { vi: "Chưa có job nào. Hoàn thiện CV rồi bấm chấm điểm.", en: "No jobs yet. Finish your CV, then score jobs." },
  fit: { vi: "Mức phù hợp", en: "Fit" },
  why: { vi: "Vì sao hợp", en: "Why it fits" },
  gaps: { vi: "Còn thiếu", en: "Gaps" },
  writeCv: { vi: "Viết CV và thư", en: "Write CV & letter" },
  openJob: { vi: "Xem job", en: "Open job" },
  hide: { vi: "Ẩn", en: "Hide" },
  pasteJd: { vi: "Hoặc dán JD của một job bất kỳ", en: "Or paste any job description" },
  company: { vi: "Công ty", en: "Company" },
  role: { vi: "Vị trí", en: "Role" },
  generate: { vi: "Tạo", en: "Generate" },
  generating: { vi: "Đang viết... (30 đến 60 giây)", en: "Writing... (30 to 60 seconds)" },
  breakdown: { vi: "Phân tích JD", en: "JD breakdown" },
  coverLetter: { vi: "Cover letter", en: "Cover letter" },
  tailoredCv: { vi: "CV theo job", en: "Tailored CV" },
  printPdf: { vi: "In hoặc lưu PDF", en: "Print or save PDF" },
  copy: { vi: "Sao chép", en: "Copy" },
  copied: { vi: "Đã sao chép", en: "Copied" },
  inboxIntro: { vi: "Dán tin nhắn hoặc email của nhà tuyển dụng. AI sẽ dịch, giải thích, kiểm tra uy tín và soạn trả lời.", en: "Paste a recruiter message or email. The AI translates, explains, checks legitimacy and drafts replies." },
  sender: { vi: "Người gửi (không bắt buộc)", en: "Sender (optional)" },
  analyze: { vi: "Phân tích", en: "Analyze" },
  legit: { vi: "Độ uy tín", en: "Legitimacy" },
  replies: { vi: "Gợi ý trả lời", en: "Suggested replies" },
  interviewIntro: { vi: "Chọn một hồ sơ ứng tuyển để tạo bộ câu hỏi phỏng vấn.", en: "Pick an application to generate an interview question set." },
  round: { vi: "Vòng phỏng vấn", en: "Interview round" },
  createSet: { vi: "Tạo bộ câu hỏi", en: "Create question set" },
  yourAnswer: { vi: "Câu trả lời của bạn", en: "Your answer" },
  getFeedback: { vi: "Chấm điểm", en: "Get feedback" },
  modelAnswer: { vi: "Câu trả lời mẫu", en: "Model answer" },
  speak: { vi: "Nói", en: "Speak" },
  stop: { vi: "Dừng", en: "Stop" },
  empty: { vi: "Chưa có dữ liệu.", en: "Nothing here yet." },
  error: { vi: "Có lỗi xảy ra. Thử lại sau.", en: "Something went wrong. Try again." },
} as const;

export type Key = keyof typeof dict;

export function getLang(): Lang {
  const v = cookies().get("lang")?.value;
  return v === "en" ? "en" : "vi";
}

export function t(lang: Lang, key: Key): string {
  return dict[key][lang];
}

export function dictFor(lang: Lang): Record<Key, string> {
  const out = {} as Record<Key, string>;
  (Object.keys(dict) as Key[]).forEach((k) => (out[k] = dict[k][lang]));
  return out;
}
