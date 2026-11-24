"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Start", icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
  { href: "/tippen", label: "Tippen", icon: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></> },
  { href: "/baum", label: "Baum", icon: <path d="M3 4h5v6H3M3 14h5v6H3M8 7h4v10H8M12 12h4M16 9h5v6h-5" /> },
  { href: "/tabelle", label: "Tabelle", icon: <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /> },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="nav">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} className={path === i.href ? "on" : ""}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>{i.icon}</svg>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
