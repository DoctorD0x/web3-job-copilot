"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ items, vertical }: { items: [string, string][]; vertical?: boolean }) {
  const path = usePathname();
  return (
    <nav className={vertical ? "mt-8 grid gap-0.5" : "flex gap-1 overflow-x-auto px-3 pb-2"}>
      {items.map(([href, label]) => {
        const active = path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${active ? "bg-brand-wash font-semibold text-brand-deep" : "text-ink-soft hover:bg-paper hover:text-ink"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
