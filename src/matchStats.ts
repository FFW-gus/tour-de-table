import type { Match } from "./matches";

export type Metric = [label: string, value: string | number];
const mean = (sum: number, count: number) =>
  count ? Math.round((sum / count) * 100) / 100 : "—";
const ratio = (count: number, total: number) =>
  total ? count + " / " + total : "—";
function streak(values: boolean[]) {
  let run = 0,
    best = 0;
  for (const value of values) {
    run = value ? run + 1 : 0;
    best = Math.max(run, best);
  }
  return best;
}
const specific: Record<string, (m: Match, i: number) => Metric[]> = {
  flip(m, i) {
    const marks = m.rounds.map((_, r) => m.busts?.[r]?.[i]);
    const known =
      marks.length > 0 && marks.every((v) => typeof v === "boolean");
    return [
      [
        "Busts",
        known ? ratio(marks.filter(Boolean).length, marks.length) : "—",
      ],
      ["Série sans Bust", known ? streak(marks.map((v) => v === false)) : "—"],
    ];
  },
  "skull-king"(m, i) {
    const cells = m.skull!.rows.slice(0, m.rounds.length).map((row) => row[i]);
    const success = cells.filter((c) => c.bid === c.tricks);
    const zero = cells.filter((c) => c.bid === 0);
    return [
      ["Paris réussis", ratio(success.length, cells.length)],
      ["Paris ratés", cells.length - success.length],
      [
        "Paris à zéro réussis",
        ratio(success.filter((c) => c.bid === 0).length, zero.length),
      ],
      [
        "Paris positifs réussis",
        ratio(
          success.filter((c) => c.bid! > 0).length,
          cells.length - zero.length,
        ),
      ],
      [
        "Écart moyen en plis",
        mean(
          cells.reduce((a, c) => a + Math.abs(c.bid! - c.tricks!), 0),
          cells.length,
        ),
      ],
      ["Plis remportés", cells.reduce((a, c) => a + c.tricks!, 0)],
      ["Bonus obtenus", success.reduce((a, c) => a + (c.bonus ?? 0), 0)],
      ["Série de paris réussis", streak(cells.map((c) => c.bid === c.tricks))],
    ];
  },
};
export function matchStats(m: Match) {
  const count = m.rounds.length,
    direction = m.game.low ? -1 : 1;
  const totals = m.players.map(() => 0);
  const led = totals.slice(),
    peak = totals.slice(),
    recovered = totals.slice();
  const series = [totals.slice()];
  for (const round of m.rounds) {
    totals.forEach((v, i) => {
      totals[i] = v + round[i]!;
    });
    const leader = Math.max(...totals.map((v) => v * direction));
    totals.forEach((v, i) => {
      const gap = leader - v * direction;
      if (!gap) led[i]++;
      recovered[i] = Math.max(recovered[i], peak[i] - gap);
      peak[i] = Math.max(peak[i], gap);
    });
    series.push(totals.slice());
  }
  return {
    count,
    series,
    players: m.players.map((player, i) => {
      const total = totals[i],
        rank = 1 + totals.filter((v) => (v - total) * direction > 0).length;
      const rounds = m.rounds
        .map((row) => row[i]!)
        .sort((a, b) => (b - a) * direction);
      const metrics: Metric[] = [
        ["Score total", total],
        ["Position", count ? rank : "—"],
        ["Moyenne par manche", mean(total, count)],
        ["Meilleure manche", rounds[0] ?? "—"],
        ["Pire manche", rounds.at(-1) ?? "—"],
        ["Manches en tête", led[i]],
        ["Retard rattrapé", recovered[i]],
        ...(specific[m.game.id]?.(m, i) ?? []),
      ];
      return { player, metrics, total, rank, i };
    }),
  };
}
