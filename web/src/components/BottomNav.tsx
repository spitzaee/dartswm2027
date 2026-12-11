"use client";
import { Gift, House, ListOrdered, Network, Target } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Start", Icon: House },
  { href: "/tippen", label: "Tippen", Icon: Target },
  { href: "/baum", label: "Baum", Icon: Network },
  { href: "/bonus", label: "Bonustipps", Icon: Gift },
  { href: "/tabelle", label: "Tabelle", Icon: ListOrdered },
];

/** Navigation: am Handy als Leiste unten, am Desktop in der Kopfzeile */
export function BottomNav({ variant = "bottom" }: { variant?: "bottom" | "top" }) {
  const path = usePathname();
  return (
    <nav className={variant === "top" ? "nav-top" : "nav"} aria-label="Hauptnavigation">
      {ITEMS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className={path === href ? "on" : ""} aria-current={path === href ? "page" : undefined}>
          <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
