/** Shown instantly while a page loads, so every click gets feedback right away. */
export default function Loading() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-live="polite">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-brand-wash"><div className="h-full w-1/3 animate-[slide_1s_ease-in-out_infinite] bg-brand" /></div>
      <div className="h-8 w-48 animate-pulse rounded-lg bg-line" />
      <div className="h-4 w-72 animate-pulse rounded bg-line" />
      {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-line/70" />)}
    </div>
  );
}
