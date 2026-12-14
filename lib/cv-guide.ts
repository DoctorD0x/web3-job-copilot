import type { CVT } from "@/lib/cv";
import type { Lang } from "@/lib/i18n";

export type Q = { id: string; q: Record<Lang, string>; hint: Record<Lang, string>; ex: Record<Lang, string>; long?: boolean };
export type Step = { title: Record<Lang, string>; qs: Q[] };

/** The guided question set for building a CV. Examples show the level of detail that makes a strong CV. */
export const STEPS: Step[] = [
  {
    title: { vi: "Mục tiêu", en: "Your goal" },
    qs: [
      { id: "roles", q: { vi: "Bạn muốn ứng tuyển vị trí nào?", en: "Which roles are you applying for?" },
        hint: { vi: "Ghi 1 đến 3 vị trí. Càng cụ thể, AI chấm job càng đúng.", en: "One to three roles. The more specific, the better the job scores." },
        ex: { vi: "Business Development, Partnership Manager, Relationship Manager", en: "Business Development, Partnership Manager, Relationship Manager" } },
      { id: "where", q: { vi: "Bạn muốn làm ở đâu, theo hình thức nào?", en: "Where do you want to work, and how?" },
        hint: { vi: "Quốc gia, thành phố, remote hay tại văn phòng. Nếu nhắm Canada, ghi rõ tình trạng giấy phép làm việc.", en: "Country, city, remote or on-site. For Canada, say your work permit status." },
        ex: { vi: "Canada (Toronto) hoặc remote; đang chờ giấy phép lao động mở. Việt Nam cũng được.", en: "Canada (Toronto) or remote; open work permit pending. Vietnam also fine." } },
      { id: "industry", q: { vi: "Ngành bạn nhắm tới?", en: "Which industries?" },
        hint: { vi: "Có thể chọn nhiều ngành.", en: "You can pick several." },
        ex: { vi: "Web3 và sàn crypto; ngân hàng; fintech thanh toán", en: "Web3 and crypto exchanges; banking; payments fintech" } },
    ],
  },
  {
    title: { vi: "Công việc gần nhất", en: "Most recent job" },
    qs: [
      { id: "job1", q: { vi: "Công ty, chức danh và thời gian làm?", en: "Company, title and dates?" },
        hint: { vi: "Ghi tháng và năm bắt đầu, kết thúc (hoặc \"đến nay\").", en: "Start and end month and year (or \"present\")." },
        ex: { vi: "Techcombank, Chuyên viên Quan hệ Khách hàng Cá nhân, 03/2022 đến nay, chi nhánh Hà Nội", en: "Techcombank, Personal Relationship Officer, 03/2022 to present, Hanoi branch" } },
      { id: "job1_tasks", long: true, q: { vi: "Hằng ngày bạn làm những việc gì?", en: "What do you do day to day?" },
        hint: { vi: "2 đến 4 việc chính. Viết ngắn, như kể cho bạn bè.", en: "Two to four main tasks. Short, like telling a friend." },
        ex: { vi: "Tìm và chăm sóc khách hàng cá nhân có tài sản; tư vấn thẻ, vay, bảo hiểm, đầu tư; phối hợp với phòng doanh nghiệp để bán chéo", en: "Find and look after affluent clients; advise on cards, loans, insurance, investments; cross-sell with the corporate team" } },
      { id: "job1_wins", long: true, q: { vi: "Thành tích có con số là gì?", en: "Which results can you put a number on?" },
        hint: { vi: "Phần quan trọng nhất của CV. Doanh số, % KPI, số khách, quy mô danh mục, xếp hạng, giải thưởng.", en: "The most important part. Revenue, % of target, clients, portfolio size, rankings, awards." },
        ex: { vi: "Đạt 135% KPI doanh số năm 2024; mở mới 320 khách hàng; quản lý danh mục 60 tỷ đồng; top 3 chi nhánh quý 2/2024", en: "135% of sales target in 2024; 320 new clients; managed a VND 60bn portfolio; top 3 in branch in Q2 2024" } },
    ],
  },
  {
    title: { vi: "Kinh nghiệm khác", en: "Other experience" },
    qs: [
      { id: "jobs_prev", long: true, q: { vi: "Các công việc trước đó?", en: "Earlier jobs?" },
        hint: { vi: "Mỗi việc một dòng: công ty, chức danh, thời gian, 1 thành tích chính. Bỏ trống nếu chưa có.", en: "One per line: company, title, dates, one key result. Leave empty if none." },
        ex: { vi: "VPBank, Chuyên viên bán hàng, 2020 đến 2022, top 10 bán thẻ tín dụng toàn vùng", en: "VPBank, Sales Officer, 2020 to 2022, top 10 credit card sales in the region" } },
      { id: "web3", long: true, q: { vi: "Bạn đã làm gì liên quan đến ngành mục tiêu?", en: "What have you done related to your target field?" },
        hint: { vi: "Dự án phụ, cộng đồng, sự kiện, khoá học, tự đầu tư. Giúp bạn chuyển ngành thuyết phục hơn.", en: "Side projects, communities, events, courses, own investing. Makes a career switch credible." },
        ex: { vi: "Tự giao dịch crypto từ 2021; mod nhóm Telegram 2.000 thành viên; dự Coin98 Insights 2024; khoá Binance Academy", en: "Trading crypto since 2021; moderator of a 2,000-member Telegram group; attended Coin98 Insights 2024; Binance Academy course" } },
    ],
  },
  {
    title: { vi: "Kỹ năng và liên hệ", en: "Skills and contact" },
    qs: [
      { id: "skills", q: { vi: "Kỹ năng và công cụ?", en: "Skills and tools?" },
        hint: { vi: "Ít nhất 5 thứ. Gồm cả kỹ năng mềm có chứng minh được.", en: "At least five. Include soft skills you can prove." },
        ex: { vi: "Đàm phán, bán chéo, CRM Salesforce, Excel, thuyết trình, quản lý danh mục khách hàng", en: "Negotiation, cross-selling, Salesforce CRM, Excel, presenting, client portfolio management" } },
      { id: "edu", q: { vi: "Học vấn và chứng chỉ?", en: "Education and certificates?" },
        hint: { vi: "Trường, ngành, năm tốt nghiệp. Chứng chỉ nếu có.", en: "School, major, graduation year. Certificates if any." },
        ex: { vi: "Học viện Ngân hàng, Tài chính Ngân hàng, 2020; IELTS 7.0", en: "Banking Academy of Vietnam, Finance and Banking, 2020; IELTS 7.0" } },
      { id: "langs", q: { vi: "Bạn dùng những ngôn ngữ nào?", en: "Languages?" },
        hint: { vi: "Ghi mức độ.", en: "Include level." },
        ex: { vi: "Tiếng Việt (bản ngữ), tiếng Anh (thành thạo)", en: "Vietnamese (native), English (fluent)" } },
      { id: "contact", q: { vi: "Họ tên, email, LinkedIn, thành phố?", en: "Full name, email, LinkedIn, city?" },
        hint: { vi: "Để in lên đầu CV.", en: "For the CV header." },
        ex: { vi: "Nguyễn Văn A, a.nguyen@gmail.com, linkedin.com/in/anguyen, Hà Nội", en: "Nguyen Van A, a.nguyen@gmail.com, linkedin.com/in/anguyen, Hanoi" } },
      { id: "avoid", q: { vi: "Có điều gì không được nhắc trong CV không?", en: "Anything the CV must not mention?" },
        hint: { vi: "Không bắt buộc. Ví dụ thông tin có NDA, tên khách hàng.", en: "Optional. E.g. NDA details, client names." },
        ex: { vi: "Không nêu tên khách hàng doanh nghiệp", en: "Don't name corporate clients" } },
    ],
  },
];

export const ALL_QS = STEPS.flatMap((s) => s.qs);

/** Turn wizard answers into one message for the CV agent. */
export function answersToMessage(lang: Lang, a: Record<string, string>): string {
  const lines = ALL_QS.filter((q) => a[q.id]?.trim()).map((q) => `${q.q[lang]}\n${a[q.id].trim()}`);
  const head = lang === "vi"
    ? "Đây là câu trả lời của tôi cho bộ câu hỏi dựng CV. Hãy lưu hết vào hồ sơ, viết lại thành CV chuẩn, rồi hỏi tôi phần còn yếu nhất."
    : "Here are my answers to the CV questions. Save everything to my profile, write it up as a proper CV, then ask me about the weakest part.";
  return `${head}\n\n${lines.join("\n\n")}`;
}

/** Checklist shown next to the CV, matching the completeness score. */
export function checklist(cv: CVT, lang: Lang): { label: string; done: boolean }[] {
  const L = (vi: string, en: string) => (lang === "vi" ? vi : en);
  return [
    { label: L("Họ tên và chức danh", "Name and headline"), done: !!cv.name && !!cv.headline },
    { label: L("Vị trí muốn ứng tuyển", "Target roles"), done: cv.targetRoles.length > 0 },
    { label: L("Tóm tắt bản thân", "Summary"), done: !!cv.summary },
    { label: L("Kinh nghiệm làm việc", "Work experience"), done: cv.experience.length > 0 },
    { label: L("Thành tích có con số", "Results with numbers"), done: cv.experience.some((e) => e.bullets.some((b) => /\d/.test(b))) },
    { label: L("Ít nhất 5 kỹ năng", "At least 5 skills"), done: cv.skills.length >= 5 },
    { label: L("Học vấn", "Education"), done: cv.education.length > 0 },
    { label: L("Ngôn ngữ", "Languages"), done: cv.languages.length > 0 },
    { label: L("Link LinkedIn hoặc portfolio", "LinkedIn or portfolio link"), done: cv.links.length > 0 },
  ];
}
