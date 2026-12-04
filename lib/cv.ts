import { z } from "zod";

export const Experience = z.object({
  company: z.string(),
  role: z.string(),
  location: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  summary: z.string().optional(),
  bullets: z.array(z.string()).default([]),
});

export const Proof = z.object({ label: z.string(), url: z.string().optional(), metric: z.string().optional() });

export const CV = z.object({
  name: z.string().optional(),
  headline: z.string().optional(),
  location: z.string().optional(),
  email: z.string().optional(),
  links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
  summary: z.string().optional(),
  years: z.number().optional(),
  targetRoles: z.array(z.string()).default([]),
  targetRegions: z.array(z.string()).default([]),
  experience: z.array(Experience).default([]),
  projects: z.array(z.object({ name: z.string(), description: z.string().optional(), url: z.string().optional() })).default([]),
  skills: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  education: z.array(z.object({ school: z.string(), degree: z.string().optional(), years: z.string().optional() })).default([]),
  awards: z.array(z.string()).default([]),
  proofs: z.array(Proof).default([]),
  constraints: z.array(z.string()).default([]),
});
export type CVT = z.infer<typeof CV>;

export function parseCV(v: unknown): CVT {
  const r = CV.safeParse(v ?? {});
  return r.success ? r.data : CV.parse({});
}

export function completeness(cv: CVT): number {
  const checks = [
    !!cv.name, !!cv.headline, !!cv.summary, cv.experience.length > 0,
    cv.experience.some((e) => e.bullets.some((b) => /\d/.test(b))),
    cv.skills.length >= 5, cv.targetRoles.length > 0, cv.links.length > 0,
    cv.education.length > 0, cv.languages.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function cvToText(cv: CVT): string {
  const l: string[] = [];
  if (cv.name) l.push(`Name: ${cv.name}`);
  if (cv.headline) l.push(`Headline: ${cv.headline}`);
  if (cv.location) l.push(`Location: ${cv.location}`);
  if (cv.years) l.push(`Years of experience: ${cv.years}`);
  if (cv.summary) l.push(`Summary: ${cv.summary}`);
  if (cv.targetRoles.length) l.push(`Target roles: ${cv.targetRoles.join(", ")}`);
  if (cv.targetRegions.length) l.push(`Target regions: ${cv.targetRegions.join(", ")}`);
  cv.experience.forEach((e) => {
    l.push(`\n${e.role} at ${e.company} (${e.start ?? "?"} to ${e.end ?? "present"})${e.summary ? ": " + e.summary : ""}`);
    e.bullets.forEach((b) => l.push(`- ${b}`));
  });
  if (cv.projects.length) l.push(`\nProjects: ${cv.projects.map((p) => `${p.name}${p.description ? " (" + p.description + ")" : ""}`).join("; ")}`);
  if (cv.skills.length) l.push(`Skills: ${cv.skills.join(", ")}`);
  if (cv.languages.length) l.push(`Languages: ${cv.languages.join(", ")}`);
  if (cv.education.length) l.push(`Education: ${cv.education.map((e) => `${e.degree ?? ""} ${e.school} ${e.years ?? ""}`.trim()).join("; ")}`);
  if (cv.awards.length) l.push(`Awards: ${cv.awards.join("; ")}`);
  if (cv.proofs.length) l.push(`Proof links: ${cv.proofs.map((p) => `${p.label}${p.metric ? " (" + p.metric + ")" : ""}`).join("; ")}`);
  if (cv.constraints.length) l.push(`Rules the user set (must follow): ${cv.constraints.join("; ")}`);
  return l.join("\n");
}
