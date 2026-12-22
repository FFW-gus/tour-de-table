export type Game = {
  id: string;
  name: string;
  color: string;
  icon: string;
  min: number | null;
  max: number | null;
  target: number | null;
  limit: number | null;
  low: boolean;
  negative: boolean;
  ties: boolean;
  quick: number[];
  bonus: number;
  penalty: number;
};
export const basic: Game = {
  id: "",
  name: "",
  color: "#7857ad",
  icon: "🎲",
  min: null,
  max: null,
  target: null,
  limit: null,
  low: false,
  negative: false,
  ties: true,
  quick: [],
  bonus: 0,
  penalty: 0,
};
export const flip: Game = {
  ...basic,
  id: "flip",
  name: "Flip Seven",
  color: "#d16042",
  icon: "7",
  target: 200,
  min: 2,
  ties: false,
};
export const invalid = (g: Game) =>
  !g.name.trim() ||
  (g.min ?? 0) > 500 ||
  (g.max ?? 0) > 500 ||
  [g.min, g.max, g.target, g.limit].some(
    (x) => x !== null && (!Number.isSafeInteger(x) || x < 1),
  ) ||
  !!(g.min && g.max && g.min > g.max) ||
  [...g.quick, g.bonus, g.penalty].some(
    (x) => !Number.isSafeInteger(x) || (!g.negative && x < 0),
  ) ||
  g.penalty < 0 ||
  g.bonus < 0;
export function triggered(g: Game, totals: number[], count: number) {
  return !!(
    (g.target && Math.max(...totals) >= g.target) ||
    (g.limit && count >= g.limit)
  );
}
