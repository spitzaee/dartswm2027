"use client";
import Link from "next/link";
import { isOpen, lockTime, type MatchView } from "@/lib/types";
import { lastName } from "@/lib/names";
import { formatCountdown, useNow } from "./useNow";

export function NextLock({ matches }: { matches: MatchView[] }) {
  const now = useNow();
  if (now === null) return <div className="card h-[104px]" />;
  const next = matches.filter((m) => isOpen(m, now)).sort((a, b) => (lockTime(a) ?? 0) - (lockTime(b) ?? 0))[0];
  if (!next) return null;
  return (
    <div className="card flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <div className="text-[13px] text-text-2">Nächster Tippschluss</div>
        <div className="num mt-1 text-2xl leading-tight font-medium">{formatCountdown((lockTime(next) ?? 0) - now)}</div>
        <div className="mt-1 text-[13px] text-text-2">
          {next.p1 ? lastName(next.p1.name) : "offen"} – {next.p2 ? lastName(next.p2.name) : "offen"}
          {!next.myTip && <span className="text-accent-text"> · noch nicht getippt</span>}
        </div>
      </div>
      <Link href="/tippen" className="btn">Jetzt tippen</Link>
    </div>
  );
}
