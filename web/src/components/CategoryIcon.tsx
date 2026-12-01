import { Earth, Hash, Medal, Mountain, Sprout, Target, TrendingDown, TrendingUp, Trophy, Venus, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  champion: Trophy, semis: Medal, german: Mountain, outsider: TrendingUp, world: Earth,
  debut: Sprout, women: Venus, worstr1: TrendingDown, s180: Target, nine: Hash,
};

/** Linien-Icon je Bonuskategorie (16px, Strich 1.5, Farbe der Textrolle) */
export function CategoryIcon({ id, className = "text-muted" }: { id: string; className?: string }) {
  const Icon = ICONS[id] ?? Target;
  return <Icon size={16} strokeWidth={1.5} className={`shrink-0 ${className}`} aria-hidden="true" />;
}
