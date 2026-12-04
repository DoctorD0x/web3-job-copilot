import type { CVT } from "@/lib/cv";

// Printable CV layout used by the profile preview, tailored CVs and the public portfolio.
export default function CVView({ cv, compact }: { cv: CVT; compact?: boolean }) {
  return (
    <article className={`text-[13.5px] leading-relaxed ${compact ? "" : "print:text-[11px]"}`}>
      <header className="border-b border-line pb-3">
        <h2 className="text-2xl font-extrabold">{cv.name || "Your name"}</h2>
        {cv.headline && <p className="mt-0.5 font-semibold text-brand-deep">{cv.headline}</p>}
        <p className="mt-1 flex flex-wrap gap-x-3 text-ink-soft">
          {cv.location && <span>{cv.location}</span>}
          {cv.email && <span>{cv.email}</span>}
          {cv.links.map((l) => (<a key={l.url} href={l.url} className="text-brand underline-offset-2 hover:underline">{l.label}</a>))}
        </p>
      </header>
      {cv.summary && <Section title="Summary"><p>{cv.summary}</p></Section>}
      {cv.experience.length > 0 && (
        <Section title="Experience">
          <div className="grid gap-3">
            {cv.experience.map((e, i) => (
              <div key={i}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <h3 className="font-bold">{e.role}, {e.company}</h3>
                  <span className="num text-xs text-ink-mute">{[e.start, e.end || "Present"].filter(Boolean).join(" to ")}</span>
                </div>
                {e.summary && <p className="text-ink-soft">{e.summary}</p>}
                <ul className="mt-1 list-disc pl-5">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
              </div>
            ))}
          </div>
        </Section>
      )}
      {cv.projects.length > 0 && (
        <Section title="Projects">
          <ul className="list-disc pl-5">{cv.projects.map((p, i) => <li key={i}><b>{p.name}</b>{p.description ? `: ${p.description}` : ""}</li>)}</ul>
        </Section>
      )}
      {cv.skills.length > 0 && <Section title="Skills"><p>{cv.skills.join(", ")}</p></Section>}
      {cv.awards.length > 0 && <Section title="Awards"><ul className="list-disc pl-5">{cv.awards.map((a, i) => <li key={i}>{a}</li>)}</ul></Section>}
      {cv.education.length > 0 && <Section title="Education"><ul className="list-disc pl-5">{cv.education.map((e, i) => <li key={i}>{[e.degree, e.school, e.years].filter(Boolean).join(", ")}</li>)}</ul></Section>}
      {cv.languages.length > 0 && <Section title="Languages"><p>{cv.languages.join(", ")}</p></Section>}
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4 break-inside-avoid-page">
      <h3 className="mb-1 border-b border-line pb-1 text-sm font-bold text-brand-deep">{title}</h3>
      {children}
    </section>
  );
}
