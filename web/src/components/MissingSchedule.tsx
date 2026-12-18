"use client";
import { ROUND_SESSIONS } from "@/lib/schedule";
import type { MatchStatus, Player, Round } from "@/lib/types";
import type { AdminMatch } from "./AdminPanel";

const fmt = (iso: string) => new Date(iso).toLocaleString("de-DE", {
  weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna",
});

/** Paarungen ohne Termin: Session auswählen, dann kann getippt werden. */
export function MissingSchedule({ matches, rounds, byId, pending, onSave }: {
  matches: AdminMatch[]; rounds: Round[]; byId: Map<number, Player>; pending: boolean;
  onSave: (id: number, u: { status: MatchStatus; score1: number | null; score2: number | null; scheduled_at: string | null }) => void;
}) {
  const open = matches.filter((m) => m.status === "scheduled" && !m.scheduled_at && m.player1_id && m.player2_id);
  if (!open.length) return null;
  return (
    <div className="card mb-4 p-4 text-sm">
      <p className="font-semibold">Termin fehlt ({open.length})</p>
      <p className="meta mb-3">
        Ohne Termin kann niemand tippen. Wird automatisch eingetragen, sobald die Ansetzung bekannt ist – oder hier die Session wählen.
      </p>
      {open.map((m) => (
        <div key={m.id} className="flex flex-wrap items-center gap-2 border-t border-line py-2">
          <div className="min-w-[180px] flex-1">
            <span className="block font-medium">{byId.get(m.player1_id!)?.name} – {byId.get(m.player2_id!)?.name}</span>
            <span className="meta">{rounds.find((r) => r.id === m.round_id)?.name}</span>
          </div>
          <select className="input !w-48" value="" disabled={pending} aria-label="Session wählen"
            onChange={(e) => e.target.value && onSave(m.id, { status: "scheduled", score1: null, score2: null, scheduled_at: e.target.value })}>
            <option value="">Session wählen</option>
            {(ROUND_SESSIONS[m.round_id] ?? []).map((s) => <option key={s} value={s}>{fmt(s)} Uhr</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}
