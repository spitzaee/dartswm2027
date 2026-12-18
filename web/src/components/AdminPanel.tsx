"use client";
import { Camera, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addMatch, addPlayer, deleteMatch, fetchResults, deletePlayer, deleteTipper, updatePlayer, type AdminUser, setPlayerDebutant, setPlayerFemale, setStat, updateMatch } from "@/app/admin-actions";
import type { SaveResult } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import type { MatchStatus, Player, Round } from "@/lib/types";
import { PlayerAvatar, UserAvatar } from "./Avatar";
import { PhotoBulkUpload } from "./PhotoBulkUpload";
import { MissingSchedule } from "./MissingSchedule";
import { QuickResults } from "./QuickResults";

export type AdminMatch = {
  id: number; round_id: string; bracket_pos: number; player1_id: number | null; player2_id: number | null;
  scheduled_at: string | null; status: MatchStatus; score1: number | null; score2: number | null;
};

/** ISO → Wert für <input type="datetime-local"> in lokaler Zeit */
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

type Tab = "today" | "results" | "matches" | "players" | "tipper" | "bonus";
type Stats = { total_180s: number | null; total_9darters: number | null; worst_avg_r1: number | null; worst_avg_r1_lead: number | null };

export function AdminPanel({ players, rounds, matches, stats, users, usersError, meId }: {
  players: Player[]; rounds: Round[]; matches: AdminMatch[]; stats: Stats;
  users: AdminUser[]; usersError: string | null; meId: string;
}) {
  const [tab, setTab] = useState<Tab>("today");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const byId = new Map(players.map((p) => [p.id, p]));

  function run(fn: () => Promise<SaveResult>, okText: string) {
    start(async () => {
      try {
        const r = await fn();
        const text = r.ok ? (r.message ?? okText) : "";
        setMsg(r.ok ? (r.warning ? { ok: false, text: `${text} – ${r.warning}` } : { ok: true, text }) : { ok: false, text: r.error });
        if (r.ok) router.refresh();
      } catch (e) {
        setMsg({ ok: false, text: (e as Error).message });
      }
    });
  }

  return (
    <div>
      <div className="seg mb-4 overflow-x-auto">
        {([["today", "Heute"], ["results", "Alle"], ["matches", "Spiele"], ["players", "Spieler"], ["tipper", "Tipper"], ["bonus", "Bonus"]] as [Tab, string][]).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`!flex-none px-3 min-[600px]:!flex-1 ${tab === k ? "on" : ""}`}>{l}</button>
        ))}
      </div>

      {msg && <p className={`mb-3 text-sm font-medium ${msg.ok ? "text-pos" : "text-neg"}`}>{msg.text}</p>}

      {tab === "today" && (
        <div className="card mb-4 flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Ergebnisse automatisch</p>
            <p className="meta">Läuft während der Sessions alle 10 Minuten. Von Hand eingetragene Ergebnisse werden nie überschrieben.</p>
          </div>
          <button className="btn-2 flex items-center gap-2" disabled={pending}
            onClick={() => run(fetchResults, "Ergebnisse geholt")}>
            <RefreshCw size={16} className={pending ? "animate-spin" : ""} /> Jetzt holen
          </button>
        </div>
      )}
      {tab === "today" && (
        <MissingSchedule matches={matches} rounds={rounds} byId={byId} pending={pending}
          onSave={(id, u) => run(() => updateMatch(id, u), "Termin gespeichert")} />
      )}
      {tab === "today" && (
        <QuickResults matches={matches} rounds={rounds} byId={byId} pending={pending}
          onSave={(id, u) => run(() => updateMatch(id, u), u.status === "finished" ? `Ergebnis ${u.score1}:${u.score2} gespeichert` : "Spiel aktualisiert")} />
      )}

      {tab === "results" && (
        <div>
          {matches.length === 0 && <Empty text="Noch keine Spiele angelegt." />}
          {matches.map((m) => (
            <ResultRow key={`${m.id}-${m.status}-${m.score1}-${m.score2}-${m.scheduled_at}`} m={m} rounds={rounds} byId={byId} pending={pending}
              onSave={(u) => run(() => updateMatch(m.id, u), "Spiel aktualisiert")} />
          ))}
        </div>
      )}

      {tab === "matches" && (
        <>
          <MatchForm players={players} rounds={rounds} pending={pending}
            onAdd={(m) => run(() => addMatch(m), "Spiel angelegt")} />
          <div className="section-title">Angelegte Spiele ({matches.length})</div>
          {matches.map((m) => (
            <div key={m.id} className="row text-sm">
              <div className="flex-1">
                <b>{byId.get(m.player1_id ?? 0)?.name ?? "offen"} – {byId.get(m.player2_id ?? 0)?.name ?? "offen"}</b>
                <small className="block text-muted">
                  {rounds.find((r) => r.id === m.round_id)?.name} · Pos. {m.bracket_pos} ·{" "}
                  {m.scheduled_at ? new Date(m.scheduled_at).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }) : "ohne Termin"}
                </small>
              </div>
              <button className="text-neg" disabled={pending}
                onClick={() => confirm("Spiel inkl. aller Tipps löschen?") && run(() => deleteMatch(m.id), "Spiel gelöscht")} aria-label="Spiel löschen"><Trash2 size={16} strokeWidth={1.5} /></button>
            </div>
          ))}
        </>
      )}

      {tab === "players" && (
        <>
          <PhotoBulkUpload players={players} />
          <PlayerForm pending={pending} onAdd={(p) => run(() => addPlayer(p), "Spieler angelegt")} />
          <PlayerList players={players} pending={pending} run={run} />
        </>
      )}

      {tab === "tipper" && (
        <div>
          {usersError && <div className="card mb-3 text-sm text-neg">{usersError}</div>}
          <p className="meta mb-3">Entfernen löscht das Konto samt allen Spiel- und Bonustipps endgültig. Die Person kann sich danach neu anmelden und startet bei 0.</p>
          {users.map((u) => (
            <div key={u.id} className="row text-sm">
              <UserAvatar name={u.display_name} url={u.avatar_url} />
              <div className="min-w-0 flex-1">
                <span className="block truncate font-medium">{u.display_name}{u.is_admin ? " · Admin" : ""}{u.id === meId ? " (du)" : ""}</span>
                <span className="meta block truncate">{u.email}</span>
                <span className="meta">
                  <span className="num">{u.tip_count}</span> Spieltipps · <span className="num">{u.bonus_count}</span> Bonustipps
                  {u.last_sign_in_at ? ` · zuletzt ${new Date(u.last_sign_in_at).toLocaleDateString("de-DE")}` : ""}
                </span>
              </div>
              {u.id !== meId && (
                <button className="text-neg" disabled={pending} aria-label={`${u.display_name} entfernen`}
                  onClick={() => confirm(`${u.display_name} (${u.email}) endgültig entfernen?

Alle Spiel- und Bonustipps werden gelöscht. Das kann nicht rückgängig gemacht werden.`)
                    && run(() => deleteTipper(u.id), `${u.display_name} entfernt`)}>
                  <Trash2 size={16} strokeWidth={1.5} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "bonus" && (
        <div className="card flex flex-col gap-3 text-sm">
          <b>Turnier-Zahlen für die Schätzfragen</b>
          <p className="text-xs text-muted">
            Die Punkte werden erst vergeben, wenn das Finale beendet ist und der Wert eingetragen ist.
            Die anderen Bonustipps (Weltmeister, Halbfinalisten, „am weitesten“) werden automatisch aus den Ergebnissen berechnet.
          </p>
          <StatRow label="Anzahl 180er" value={stats.total_180s} pending={pending}
            onSave={(v) => run(() => setStat("total_180s", v), "180er gespeichert")} />
          <div className="flex items-center gap-2">
            <span className="flex-1 font-medium">Schlechtester Average R1</span>
            <select className="input !w-48" value={stats.worst_avg_r1 ?? ""} disabled={pending}
              onChange={(e) => run(() => setStat("worst_avg_r1", e.target.value ? Number(e.target.value) : null), "Gespeichert")}>
              <option value="">– noch offen –</option>
              {[...players].sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex-1 font-medium">
              Bisher schlechtester R1
              <span className="block text-xs font-normal text-muted">vorläufig – alle anderen mit beendetem R1-Spiel werden durchgestrichen, gibt noch keine Punkte</span>
            </span>
            <select className="input !w-48" value={stats.worst_avg_r1_lead ?? ""} disabled={pending}
              onChange={(e) => run(() => setStat("worst_avg_r1_lead", e.target.value ? Number(e.target.value) : null), "Gespeichert")}>
              <option value="">– keiner –</option>
              {[...players].sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <StatRow label="Anzahl 9-Darter" value={stats.total_9darters} pending={pending}
            onSave={(v) => run(() => setStat("total_9darters", v), "9-Darter gespeichert")} />
        </div>
      )}
    </div>
  );
}

function StatRow({ label, value, pending, onSave }: {
  label: string; value: number | null; pending: boolean; onSave: (v: number | null) => void;
}) {
  const [v, setV] = useState(value?.toString() ?? "");
  return (
    <div className="flex items-center gap-2">
      <span className="flex-1 font-medium">{label}</span>
      <input className="input !w-28 text-center" inputMode="numeric" value={v} placeholder="–"
        onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} />
      <button className="btn" disabled={pending} onClick={() => onSave(v === "" ? null : Number(v))}>Speichern</button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="card text-center text-sm text-muted">{text}</div>;
}

function ResultRow({ m, rounds, byId, pending, onSave }: {
  m: AdminMatch; rounds: Round[]; byId: Map<number, Player>; pending: boolean;
  onSave: (u: { status: MatchStatus; score1: number | null; score2: number | null; scheduled_at: string | null }) => void;
}) {
  const [status, setStatus] = useState<MatchStatus>(m.status);
  const [s1, setS1] = useState(m.score1?.toString() ?? "");
  const [s2, setS2] = useState(m.score2?.toString() ?? "");
  const [when, setWhen] = useState(toLocalInput(m.scheduled_at));
  const round = rounds.find((r) => r.id === m.round_id);
  const num = (v: string) => (v === "" ? null : Number(v));

  return (
    <div className="card mb-3 text-sm">
      <div className="mb-2 flex justify-between text-muted">
        <span>{round?.name} · Best of {round ? 2 * round.sets_to_win - 1 : "?"}</span><span>#{m.id}</span>
      </div>
      <div className="mb-3 grid grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-2">
        <b className="text-right">{byId.get(m.player1_id ?? 0)?.name ?? "offen"}</b>
        <input className="input !w-12 !px-1 text-center" inputMode="numeric" value={s1} onChange={(e) => setS1(e.target.value)} />
        <span>:</span>
        <input className="input !w-12 !px-1 text-center" inputMode="numeric" value={s2} onChange={(e) => setS2(e.target.value)} />
        <b>{byId.get(m.player2_id ?? 0)?.name ?? "offen"}</b>
      </div>
      <div className="flex flex-wrap gap-2">
        <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value as MatchStatus)}>
          <option value="scheduled">Angesetzt</option>
          <option value="live">Live</option>
          <option value="finished">Beendet</option>
          <option value="cancelled">Abgesagt</option>
        </select>
        <input type="datetime-local" className="input !w-auto flex-1" value={when} onChange={(e) => setWhen(e.target.value)} />
        <button className="btn" disabled={pending}
          onClick={() => onSave({ status, score1: num(s1), score2: num(s2), scheduled_at: fromLocalInput(when) })}>Speichern</button>
      </div>
    </div>
  );
}

function MatchForm({ players, rounds, pending, onAdd }: {
  players: Player[]; rounds: Round[]; pending: boolean;
  onAdd: (m: { round_id: string; bracket_pos: number; player1_id: number | null; player2_id: number | null; scheduled_at: string | null }) => void;
}) {
  const [round, setRound] = useState(rounds[0]?.id ?? "r1");
  const [pos, setPos] = useState("1");
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [when, setWhen] = useState("");
  const sel = (v: string, set: (v: string) => void, label: string) => (
    <select className="input" value={v} onChange={(e) => set(e.target.value)}>
      <option value="">{label} (offen)</option>
      {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
  return (
    <form className="card flex flex-col gap-2 text-sm" onSubmit={(e) => {
      e.preventDefault();
      onAdd({ round_id: round, bracket_pos: Number(pos), player1_id: p1 ? Number(p1) : null, player2_id: p2 ? Number(p2) : null, scheduled_at: fromLocalInput(when) });
    }}>
      <b>Neues Spiel</b>
      <div className="flex gap-2">
        <select className="input" value={round} onChange={(e) => setRound(e.target.value)}>
          {rounds.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <input className="input !w-28" type="number" min={1} value={pos} onChange={(e) => setPos(e.target.value)} title="Position im Turnierbaum" />
      </div>
      {sel(p1, setP1, "Spieler 1")}
      {sel(p2, setP2, "Spieler 2")}
      <label className="text-muted">Angesetzte Startzeit = Tippschluss (Session-Start)</label>
      <input className="input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      <button className="btn" disabled={pending}>Spiel anlegen</button>
    </form>
  );
}

function PlayerForm({ pending, onAdd }: {
  pending: boolean;
  onAdd: (p: { name: string; nickname: string; country_code: string; world_rank: number | null; photo_url: string; is_debutant: boolean; is_female: boolean }) => void;
}) {
  const [f, setF] = useState({ name: "", nickname: "", country_code: "", world_rank: "", photo_url: "" });
  const [debut, setDebut] = useState(false);
  const [female, setFemale] = useState(false);
  const [upMsg, setUpMsg] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function upload(file: File) {
    setUpMsg("Lade hoch…");
    const supabase = createClient();
    const path = `${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
    const { error } = await supabase.storage.from("players").upload(path, file, { contentType: file.type });
    if (error) return setUpMsg(`Fehler: ${error.message}`);
    setF((x) => ({ ...x, photo_url: supabase.storage.from("players").getPublicUrl(path).data.publicUrl }));
    setUpMsg("Foto hochgeladen ");
  }

  return (
    <form className="card flex flex-col gap-2 text-sm" onSubmit={(e) => {
      e.preventDefault();
      onAdd({ ...f, world_rank: f.world_rank ? Number(f.world_rank) : null, is_debutant: debut, is_female: female });
      setDebut(false);
      setFemale(false);
      setF({ name: "", nickname: "", country_code: "", world_rank: "", photo_url: "" });
      setUpMsg("");
    }}>
      <b>Neuer Spieler</b>
      <input className="input" placeholder="Name, z. B. Luke Littler" value={f.name} onChange={set("name")} required />
      <input className="input" placeholder="Spitzname, z. B. The Nuke" value={f.nickname} onChange={set("nickname")} />
      <div className="flex gap-2">
        <input className="input" placeholder="Land (ENG, GER …)" maxLength={3} value={f.country_code} onChange={set("country_code")} />
        <input className="input" placeholder="Weltrangliste" type="number" value={f.world_rank} onChange={set("world_rank")} />
      </div>
      <div className="flex items-center gap-2">
        <input className="input" placeholder="Foto-URL oder hochladen" value={f.photo_url} onChange={set("photo_url")} />
        <label className="btn !bg-raised !text-text cursor-pointer">
          <Camera size={16} strokeWidth={1.5} aria-label="Foto hochladen" /><input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
      </div>
      {upMsg && <span className="text-muted">{upMsg}</span>}
      <label className="flex items-center gap-2 text-muted">
        <input type="checkbox" checked={debut} onChange={(e) => setDebut(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
        WM-Debütant (erste WM-Teilnahme)
      </label>
      <label className="flex items-center gap-2 text-muted">
        <input type="checkbox" checked={female} onChange={(e) => setFemale(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
        Spielerin (für „Beste Frau“)
      </label>
      <button className="btn" disabled={pending}>Spieler anlegen</button>
    </form>
  );
}

function PlayerList({ players, pending, run }: {
  players: Player[]; pending: boolean; run: (fn: () => Promise<SaveResult>, okText: string) => void;
}) {
  const [q, setQ] = useState("");
  const [onlyNoNick, setOnlyNoNick] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const list = players.filter((p) =>
    (!onlyNoNick || !p.nickname) && `${p.name} ${p.nickname ?? ""} ${p.country_code ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <div className="section-title">Spieler ({players.length})</div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input className="input max-w-[280px]" placeholder="Spieler suchen" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-text-2">
          <input type="checkbox" checked={onlyNoNick} onChange={(e) => setOnlyNoNick(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          nur ohne Spitzname ({players.filter((p) => !p.nickname).length})
        </label>
      </div>
      {list.map((p) => editId === p.id ? (
        <PlayerEdit key={p.id} p={p} pending={pending} onCancel={() => setEditId(null)}
          onSave={(u) => { run(() => updatePlayer(p.id, u), `${u.name} gespeichert`); setEditId(null); }} />
      ) : (
        <div key={p.id} className="row flex-wrap text-sm">
          <PlayerAvatar player={p} size={40} />
          <div className="min-w-0 flex-1">
            <span className="block truncate font-medium">{p.name}</span>
            <span className="meta block truncate">
              {p.country_code} · {p.world_rank ? `Nr. ${p.world_rank}` : "ohne Rang"} · {p.nickname ?? <span className="text-accent-text">kein Spitzname</span>}
            </span>
          </div>
          <button disabled={pending} title="Bearbeiten" aria-label={`${p.name} bearbeiten`} className="text-text-2 hover:text-text" onClick={() => setEditId(p.id)}>
            <Pencil size={16} strokeWidth={1.5} />
          </button>
          <button className="text-neg" disabled={pending}
            onClick={() => confirm(`${p.name} löschen?`) && run(() => deletePlayer(p.id), "Spieler gelöscht")} aria-label="Spieler löschen"><Trash2 size={16} strokeWidth={1.5} /></button>
          <div className="flex basis-full gap-2 pl-[52px] min-[700px]:basis-auto min-[700px]:pl-0">
            <button disabled={pending} title="WM-Debütant umschalten"
              className={`rounded-md border px-2 py-1 text-xs transition-colors ${p.is_debutant ? "border-accent text-accent-text" : "border-line text-muted"}`}
              onClick={() => run(() => setPlayerDebutant(p.id, !p.is_debutant), p.is_debutant ? "Debütant entfernt" : "Als Debütant markiert")}>
              {p.is_debutant ? "Debütant" : "kein Debütant"}
            </button>
            <button disabled={pending} title="Spielerin umschalten"
              className={`rounded-md border px-2 py-1 text-xs transition-colors ${p.is_female ? "border-accent text-accent-text" : "border-line text-muted"}`}
              onClick={() => run(() => setPlayerFemale(p.id, !p.is_female), p.is_female ? "Markierung Frau entfernt" : "Als Spielerin markiert")}>
              {p.is_female ? "Spielerin" : "keine Spielerin"}
            </button>
          </div>
        </div>
      ))}
      {list.length === 0 && <p className="meta">Keine Spieler gefunden</p>}
    </>
  );
}

function PlayerEdit({ p, pending, onSave, onCancel }: {
  p: Player; pending: boolean;
  onSave: (u: { name: string; nickname: string; country_code: string; world_rank: number | null }) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState({ name: p.name, nickname: p.nickname ?? "", country_code: p.country_code ?? "", world_rank: p.world_rank?.toString() ?? "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="card mb-1 flex flex-col gap-2 text-sm" onSubmit={(e) => {
      e.preventDefault();
      onSave({ ...f, world_rank: f.world_rank ? Number(f.world_rank) : null });
    }}>
      <div className="flex items-center gap-3">
        <PlayerAvatar player={p} size={40} />
        <input className="input" value={f.name} onChange={set("name")} aria-label="Name" required />
      </div>
      <input className="input" placeholder="Spitzname, z. B. The Rebel" value={f.nickname} onChange={set("nickname")} aria-label="Spitzname" autoFocus />
      <div className="flex gap-2">
        <input className="input" placeholder="Land (ENG, GER …)" maxLength={3} value={f.country_code} onChange={set("country_code")} aria-label="Land" />
        <input className="input" placeholder="Weltrangliste" inputMode="numeric" value={f.world_rank} onChange={(e) => setF({ ...f, world_rank: e.target.value.replace(/\D/g, "") })} aria-label="Weltranglistenplatz" />
      </div>
      <div className="flex gap-2">
        <button className="btn" disabled={pending}>Speichern</button>
        <button type="button" className="btn-2" onClick={onCancel}>Abbrechen</button>
      </div>
    </form>
  );
}
