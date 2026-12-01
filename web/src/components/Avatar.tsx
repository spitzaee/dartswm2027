import { initials } from "@/lib/names";
import type { Player } from "@/lib/types";

/** Rundes Bild für Mitspieler – ohne Foto neutrale Fläche mit Anfangsbuchstabe */
export function UserAvatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  return (
    <div className={`av ${url ? "zoomable" : ""}`} style={{ width: size, height: size, fontSize: size * 0.4 }}
      data-zoom-src={url ?? undefined} data-zoom-title={url ? name : undefined}>
      {url ? <img src={url} alt={name} /> : name[0]?.toUpperCase()}
    </div>
  );
}

/** Eckiges Foto für Darts-Spieler, mit Länderkürzel */
export function PlayerAvatar({ player, size = 56 }: { player: Player | null; size?: number }) {
  if (!player) return <div className="av p" style={{ width: size, height: size }} />;
  return (
    <div className={`av p ${player.photo_url ? "zoomable" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.32 }}
      data-zoom-src={player.photo_url ?? undefined}
      data-zoom-title={player.photo_url ? player.name : undefined}
      data-zoom-sub={player.photo_url ? [player.nickname, player.country_code, player.world_rank ? `Weltrangliste ${player.world_rank}` : null].filter(Boolean).join(" · ") : undefined}
      data-zoom-credit={player.photo_credit ?? undefined}
      data-zoom-credit-url={player.photo_source ?? undefined}>
      {player.photo_url ? <img src={player.photo_url} alt={player.name} /> : initials(player.name)}
      {player.country_code && size >= 40 && <span className="cc">{player.country_code}</span>}
    </div>
  );
}
