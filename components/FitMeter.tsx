// Signature element: fit score as a 10-step meter with the number in front.
export default function FitMeter({ score, size = "md" }: { score: number; size?: "md" | "lg" }) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const tone = s >= 75 ? "bg-good" : s >= 50 ? "bg-brand" : s >= 30 ? "bg-warn" : "bg-ink-mute";
  const text = s >= 75 ? "text-good" : s >= 50 ? "text-brand" : s >= 30 ? "text-warn" : "text-ink-mute";
  const lit = Math.round(s / 10);
  return (
    <div className="flex items-center gap-3" aria-label={`Fit ${s} of 100`}>
      <span className={`num font-extrabold ${text} ${size === "lg" ? "text-4xl" : "text-2xl"}`}>{s}</span>
      <span className="flex gap-[3px]" aria-hidden>
        {Array.from({ length: 10 }).map((_, i) => (
          <span key={i} className={`${size === "lg" ? "h-6 w-2" : "h-4 w-1.5"} rounded-sm ${i < lit ? tone : "bg-line"}`} />
        ))}
      </span>
    </div>
  );
}
