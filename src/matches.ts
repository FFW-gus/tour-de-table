import { engine } from "./engines";
import { type Log } from "./skull";
import type { Game } from "./rules";
import { guest, uid, type Player } from "./players";
export type Round = (number | null)[];
export type Match = {
  id: string;
  game: Game;
  players: Player[];
  reverse: boolean;
  start: number;
  end: number;
  rounds: Round[];
  draft: Round;
  inputs: string[];
  skull?: Log;
  busts?: (boolean | null)[][];
  manual: boolean;
};
export function create(game: Game, players?: Player[], reverse = false): Match {
  const n =
    players?.length ?? Math.max(game.min || 1, Math.min(game.max || 4, 4));
  return {
    ...engine(game)?.init(n),
    ...(game.id === "flip" ? { busts: [Array(n).fill(null)] } : {}),
    id: uid(),
    game: { ...game },
    players: players ?? Array.from({ length: n }, (_, i) => guest(i)),
    reverse,
    start: 0,
    end: 0,
    rounds: [],
    draft: Array(n).fill(null),
    inputs: Array(n).fill(""),
    manual: false,
  };
}
export function resize(m: Match, players: Player[]) {
  return { ...create(m.game, players, m.reverse), id: m.id };
}
export function record(
  m: Match,
  i: number,
  v: number,
  r = m.rounds.length,
  bust = false,
) {
  if (!Number.isSafeInteger(v) || (!m.game.negative && v < 0))
    throw Error("Score invalide");
  const next = structuredClone(m);
  (next.rounds[r] ?? next.draft)[i] = v;
  if (m.game.id === "flip") {
    next.busts ??= [...m.rounds, m.draft].map((row) => row.map(() => null));
    next.busts[r][i] = bust && v === 0;
  }
  if (r === m.rounds.length) next.inputs[i] = "";
  return next;
}
export function reopen(m: Match): Match {
  return {
    ...m,
    draft: m.rounds.at(-1)!,
    ...(m.busts ? { busts: m.busts.slice(0, -1) } : {}),
    rounds: m.rounds.slice(0, -1),
    inputs: m.inputs.map(() => ""),
    manual: false,
  };
}
