import { initials } from "@/lib/names";
import type { Player } from "@/lib/types";

const GRADIENTS = [
  ["#ff7a18", "#af002d"], ["#3a7bd5", "#00d2ff"], ["#ff8a00", "#e52e71"], ["#11998e", "#38ef7d"],
  ["#8e2de2", "#4a00e0"], ["#f7971e", "#ffd200"], ["#c31432", "#240b36"], ["#ee0979", "#ff6a00"],
  ["#4568dc", "#b06ab3"], ["#00b09b", "#96c93d"], ["#36d1dc", "#5b86e5"], ["#f093fb", "#f5576c"],
];

function gradientFor(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = GRADIENTS[h % GRADIENTS.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}


/** Rundes Avatar für Mitspieler */
export function UserAvatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  return (
    <div className={`av ${url ? "zoomable" : ""}`} style={{ width: size, height: size, fontSize: size * 0.4, background: gradientFor(name) }}
      data-zoom-src={url ?? undefined} data-zoom-title={url ? name : undefined}>
      {url ? <img src={url} alt={name} /> : name[0]?.toUpperCase()}
    </div>
  );
}

/** Eckiges Foto/Avatar für Darts-Spieler, mit Länderkürzel */
export function PlayerAvatar({ player, size = 56 }: { player: Player | null; size?: number }) {
  if (!player) return <div className="av p" style={{ width: size, height: size, background: "var(--card2)" }}>?</div>;
  return (
    <div className={`av p ${player.photo_url ? "zoomable" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.34, background: gradientFor(player.name) }}
      data-zoom-src={player.photo_url ?? undefined}
      data-zoom-title={player.photo_url ? player.name : undefined}
      data-zoom-sub={player.photo_url ? [player.nickname, player.country_code, player.world_rank ? `#${player.world_rank}` : null].filter(Boolean).join(" · ") : undefined}
      data-zoom-credit={player.photo_credit ?? undefined}
      data-zoom-credit-url={player.photo_source ?? undefined}>
      {player.photo_url ? <img src={player.photo_url} alt={player.name} /> : initials(player.name)}
      {player.country_code && size >= 40 && <span className="cc">{player.country_code}</span>}
    </div>
  );
}
