import type { Match } from "./matches";
import { basic, type Game } from "./rules";
export const skull: Game = {
  ...basic,
  id: "skull-king",
  name: "Skull King",
  color: "#19657b",
  icon: "⚓",
  min: 2,
  max: 8,
  limit: 10,
  negative: true,
};
export type Cell = {
  bid: number | null;
  tricks: number | null;
  bonus: number | null;
};
export type Log = { results: boolean; rows: Cell[][] };
export const empty = (n: number): Cell[] =>
  Array.from({ length: n }, () => ({ bid: null, tricks: null, bonus: null }));
export function points(cards: number, { bid, tricks, bonus }: Cell) {
  if (bid === null || tricks === null) return null;
  if (bid === tricks)
    return (bid === 0 ? 10 * cards : 20 * tricks) + (bonus ?? 0);
  return bid === 0 ? -10 * cards : -10 * Math.abs(bid - tricks);
}
export function problem(row: Cell[], cards: number) {
  if (
    row.some((c) =>
      [c.bid, c.tricks].some(
        (v) => v !== null && (!Number.isInteger(v) || v < 0 || v > cards),
      ),
    )
  )
    return "Paris et plis entre 0 et " + cards + ".";
  if (
    row.some(
      (c) =>
        c.bonus !== null &&
        (!Number.isSafeInteger(c.bonus) || c.bonus < 0 || c.bonus > 999999),
    )
  )
    return "Bonus invalide.";
  const won = row.reduce((s, c) => s + (c.tricks ?? 0), 0);
  return won > cards
    ? won + " plis saisis pour " + cards + " carte(s). Corrigez les plis."
    : "";
}
export function writeRow(
  m: Match,
  r: number,
  row: Cell[],
  results = m.skull!.results,
) {
  const next = structuredClone(m);
  next.skull!.rows[r] = row;
  next.skull!.results = results;
  const values = row.map((c) => points(r + 1, c));
  if (r < m.rounds.length) {
    if (problem(row, r + 1) || values.includes(null))
      throw Error("Correction invalide");
    next.rounds[r] = values;
  } else next.draft = results ? values : values.map(() => null);
  return next;
}
export function advance(m: Match) {
  const k = m.skull!,
    r = m.rounds.length,
    row = k.rows[r];
  if (
    !k.results ||
    r >= 10 ||
    problem(row, r + 1) ||
    row.some(
      (c, i) => points(r + 1, c) === null || points(r + 1, c) !== m.draft[i],
    )
  )
    throw Error("Résultats incohérents");
  return {
    results: false,
    rows: r === 9 ? k.rows : [...k.rows, empty(m.players.length)],
  };
}
export function checkLog(m: Match) {
  if (m.game.id !== skull.id) return m.skull === undefined;
  const k = m.skull,
    n = m.players.length,
    r = m.rounds.length;
  if (
    !k ||
    typeof k.results !== "boolean" ||
    !Array.isArray(k.rows) ||
    r > 10 ||
    !!m.end !== (r === 10) ||
    k.rows.length !== r + (m.end ? 0 : 1) ||
    n < 2 ||
    n > 8 ||
    m.game.limit !== 10 ||
    m.game.low ||
    !m.game.negative ||
    !m.game.ties ||
    m.game.target !== null ||
    m.manual
  )
    return false;
  return k.rows.every(
    (row, j) =>
      Array.isArray(row) &&
      row.length === n &&
      row.every((c, i) => {
        if (
          !c ||
          Object.values({ a: c.bid, b: c.tricks, d: c.bonus }).some(
            (v) =>
              v !== null && (!Number.isSafeInteger(v) || v < 0 || v > 999999),
          )
        )
          return false;
        if (j < r)
          return !problem(row, j + 1) && points(j + 1, c) === m.rounds[j][i];
        return k.results
          ? c.bid !== null && c.bid <= j + 1 && points(j + 1, c) === m.draft[i]
          : m.draft[i] === null;
      }),
  );
}
