import { structured, MODEL, langName } from "@/lib/ai";
import { cvToText, CV, type CVT } from "@/lib/cv";
import { WRITING_RULES, deepStrip } from "@/lib/writing";
import { WORK_AUTH_TEXT, type PrefsT } from "@/lib/prefs";

export type Analysis = {
  summary: string; realJob: string; level: string;
  mustHaves: { need: string; proof: string; status: "strong" | "partial" | "gap" }[];
  niceToHaves: string[]; redFlags: string[]; keywords: string[]; angle: string; gapPlan: string[];
};

const cvSchema = {
  type: "object",
  properties: {
    name: { type: "string" }, headline: { type: "string" }, location: { type: "string" }, email: { type: "string" }, summary: { type: "string" },
    links: { type: "array", items: { type: "object", properties: { label: { type: "string" }, url: { type: "string" } }, required: ["label", "url"] } },
    experience: { type: "array", items: { type: "object", properties: { company: { type: "string" }, role: { type: "string" }, location: { type: "string" }, start: { type: "string" }, end: { type: "string" }, bullets: { type: "array", items: { type: "string" } } }, required: ["company", "role", "bullets"] } },
    projects: { type: "array", items: { type: "object", properties: { name: { type: "string" }, description: { type: "string" }, url: { type: "string" } }, required: ["name"] } },
    skills: { type: "array", items: { type: "string" } }, languages: { type: "array", items: { type: "string" } },
    education: { type: "array", items: { type: "object", properties: { school: { type: "string" }, degree: { type: "string" }, years: { type: "string" } }, required: ["school"] } },
    awards: { type: "array", items: { type: "string" } },
  },
  required: ["headline", "summary", "experience", "skills"],
};

export async function tailor(cv: CVT, prefs: PrefsT, job: { company: string; title: string; jd: string }, lang: "vi" | "en") {
  const profile = `${cvToText(cv)}\nWork authorization: ${WORK_AUTH_TEXT[prefs.workAuthCA]}`;
  const jobText = `${job.title} at ${job.company}\n\n${job.jd.slice(0, 14000)}`;
  const docLang = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(job.jd) ? "Vietnamese" : /[àâçéèêëîïôûù]/.test(job.jd) && /\b(le|la|les|nous|vous|poste)\b/i.test(job.jd) ? "French" : "English";

  const [a, b] = await Promise.all([
    structured<{ analysis: Analysis; cover_letter: string }>({
      name: "application_pack", maxTokens: 5000, model: MODEL,
      system: `You are a senior recruiter and career writer. First break the job down honestly, then write a cover letter.
Breakdown fields are written in ${langName(lang)} (the user's language). The cover letter is written in ${docLang}.
Cover letter: 250 to 350 words. Open with the single most relevant proof for this company, not "I am writing to apply".
Then one line like "Your post asks for X, Y and Z. Here is what I have done on each:" and 3 to 4 short bullets (JD need plus a concrete number).
If a must-have or eligibility rule is not met (work authorization, language, years), add one honest short paragraph and how the gap closes.
End with: CV attached, portfolio link if the profile has one, a plain sign-off with the name. No placeholders for the date or address block.
${WRITING_RULES}`,
      prompt: `CANDIDATE PROFILE\n${profile}\n\nJOB\n${jobText}`,
      schema: {
        type: "object",
        properties: {
          analysis: {
            type: "object",
            properties: {
              summary: { type: "string", description: "2 to 3 sentences: what this company does and what the role is for." },
              realJob: { type: "string", description: "What the person will actually do day to day, in plain words." },
              level: { type: "string", description: "Seniority the post really wants, and whether the candidate matches." },
              mustHaves: { type: "array", items: { type: "object", properties: { need: { type: "string" }, proof: { type: "string", description: "Candidate's matching fact with a number, or what is missing." }, status: { type: "string", enum: ["strong", "partial", "gap"] } }, required: ["need", "proof", "status"] } },
              niceToHaves: { type: "array", items: { type: "string" } },
              redFlags: { type: "array", items: { type: "string" }, description: "Eligibility blockers, vague pay, scam signs, unrealistic scope. Empty if none." },
              keywords: { type: "array", items: { type: "string" }, description: "JD phrases the CV should mirror where true." },
              angle: { type: "string", description: "The one story the application should tell." },
              gapPlan: { type: "array", items: { type: "string" }, description: "How to address each gap honestly." },
            },
            required: ["summary", "realJob", "level", "mustHaves", "niceToHaves", "redFlags", "keywords", "angle", "gapPlan"],
          },
          cover_letter: { type: "string" },
        },
        required: ["analysis", "cover_letter"],
      },
    }),
    structured<{ cv: unknown }>({
      name: "tailored_cv", maxTokens: 6000, model: MODEL,
      system: `You tailor a CV to one job. Language: ${docLang}.
Keep every fact true to the profile: same employers, titles, dates and numbers. You may reorder, cut, merge and reword bullets to mirror the JD's words where true.
Headline: the target role framed with the candidate's real strengths. Summary: 3 to 4 lines leading with the 2 or 3 numbers most relevant to this job.
Experience: most relevant bullets first, 3 to 5 bullets per recent role, fewer for old ones. Keep it to about 2 pages.
Skills: put JD-relevant true skills first. Keep links, education, languages and awards.
${WRITING_RULES}`,
      prompt: `CANDIDATE PROFILE\n${profile}\n\nJOB\n${jobText}`,
      schema: { type: "object", properties: { cv: cvSchema }, required: ["cv"] },
    }),
  ]);
  const tailored = CV.safeParse({ ...b.cv as object, name: cv.name, email: cv.email, links: (b.cv as CVT).links?.length ? (b.cv as CVT).links : cv.links });
  return deepStrip({ analysis: a.analysis, cover_letter: a.cover_letter, cv: tailored.success ? tailored.data : cv });
}
