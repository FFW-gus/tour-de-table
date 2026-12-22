import type { Match } from "./matches";
import { scores } from "./scores";
export function stats(matches: Match[]) {
  const map = new Map<string, { name: string; played: number; wins: number }>();
  for (const m of matches) {
    const { leaders } = scores(m);
    m.players.forEach(({ id, name }, i) => {
      const s = map.get(id) ?? { name, wins: 0, played: 0 };
      s.played++;
      if (leaders.length === 1 && leaders.includes(i)) s.wins++;
      map.set(id, s);
    });
  }
  return [...map.values()].sort(
    (a, b) => b.wins - a.wins || a.played - b.played,
  );
}
