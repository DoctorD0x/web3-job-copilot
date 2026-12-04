import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import { parseCV } from "@/lib/cv";

async function load(handle: string) {
  const { data } = await supabaseServer().from("profiles").select("cv,handle,portfolio_public").eq("handle", handle.toLowerCase()).eq("portfolio_public", true).maybeSingle();
  return data ? parseCV(data.cv) : null;
}

export async function generateMetadata({ params }: { params: { handle: string } }): Promise<Metadata> {
  const cv = await load(params.handle);
  return { title: cv?.name ? `${cv.name}, portfolio` : "Portfolio", description: cv?.headline };
}

export default async function Portfolio({ params }: { params: { handle: string } }) {
  const cv = await load(params.handle);
  if (!cv) notFound();
  const proofs = cv.proofs.filter((p) => p.metric);
  return (
    <div className="mx-auto max-w-3xl">
      <header className="py-6">
        <h1 className="text-4xl font-extrabold md:text-5xl">{cv.name}</h1>
        {cv.headline && <p className="mt-2 text-lg font-semibold text-brand-deep">{cv.headline}</p>}
        {cv.summary && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">{cv.summary}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {cv.links.map((l) => <a key={l.url} href={l.url} className="btn" target="_blank" rel="noreferrer">{l.label}</a>)}
        </div>
      </header>

      {proofs.length > 0 && (
        <section className="mb-8 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 md:grid-cols-3" aria-label="Results">
          {proofs.map((p, i) => (
            <div key={i} className="bg-panel p-4">
              <p className="num text-2xl font-extrabold">{p.metric}</p>
              <p className="mt-1 text-sm text-ink-soft">{p.url ? <a href={p.url} className="underline decoration-line underline-offset-4 hover:decoration-brand" target="_blank" rel="noreferrer">{p.label}</a> : p.label}</p>
            </div>
          ))}
        </section>
      )}

      <section className="grid gap-6">
        <h2>Experience</h2>
        <ol className="relative grid gap-6 border-l-2 border-line pl-6">
          {cv.experience.map((e, i) => (
            <li key={i} className="relative">
              <span aria-hidden className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-brand bg-panel" />
              <p className="num text-xs text-ink-mute">{[e.start, e.end || "Present"].filter(Boolean).join(" to ")}</p>
              <h3 className="text-lg">{e.role}, {e.company}</h3>
              <ul className="mt-2 grid gap-1.5 text-[15px] leading-relaxed">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
            </li>
          ))}
        </ol>
      </section>

      {(cv.skills.length > 0 || cv.awards.length > 0) && (
        <section className="mt-10 grid gap-6 md:grid-cols-2">
          {cv.skills.length > 0 && <div><h2 className="mb-2">Skills</h2><div className="flex flex-wrap gap-1.5">{cv.skills.map((s) => <span key={s} className="tag">{s}</span>)}</div></div>}
          {cv.awards.length > 0 && <div><h2 className="mb-2">Awards</h2><ul className="grid gap-1 text-[15px]">{cv.awards.map((a) => <li key={a}>{a}</li>)}</ul></div>}
        </section>
      )}
      <p className="mt-12 text-sm text-ink-mute">Built with Web3 Job Copilot</p>
    </div>
  );
}
