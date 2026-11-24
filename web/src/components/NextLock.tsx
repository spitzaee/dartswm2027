"use client";
import Link from "next/link";
import { isOpen, lockTime, type MatchView } from "@/lib/types";
import { formatCountdown, useNow } from "./useNow";

export function NextLock({ matches }: { matches: MatchView[] }) {
  const now = useNow();
  if (now === null) return <div className="lockbar h-[92px]" />;
  const next = matches.filter((m) => isOpen(m, now)).sort((a, b) => (lockTime(a) ?? 0) - (lockTime(b) ?? 0))[0];
  if (!next) return null;
  return (
    <div className="lockbar">
      <div className="flex-1">
        <div className="text-xs font-bold tracking-wide text-muted">NÄCHSTER TIPPSCHLUSS</div>
        <div className="text-[22px] font-extrabold tabular-nums">{formatCountdown((lockTime(next) ?? 0) - now)}</div>
        <div className="text-[13px]">
          {next.p1?.name} vs {next.p2?.name}
          {!next.myTip && <b className="text-red"> · noch offen</b>}
        </div>
      </div>
      <Link href="/tippen" className="btn">Jetzt tippen</Link>
    </div>
  );
}
