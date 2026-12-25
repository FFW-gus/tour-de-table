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
  manual: boolean;
};
export function create(game: Game, players?: Player[], reverse = false): Match {
  const n =
    players?.length ?? Math.max(game.min || 1, Math.min(game.max || 4, 4));
  return {
    ...engine(game)?.init(n),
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
export function record(m: Match, i: number, v: number, r = m.rounds.length) {
  if (!Number.isSafeInteger(v) || (!m.game.negative && v < 0))
    throw Error("Score invalide");
  const next = structuredClone(m);
  (next.rounds[r] ?? next.draft)[i] = v;
  if (r === m.rounds.length) next.inputs[i] = "";
  return next;
}
export function reopen(m: Match): Match {
  return {
    ...m,
    draft: m.rounds.at(-1)!,
    rounds: m.rounds.slice(0, -1),
    inputs: m.inputs.map(() => ""),
    manual: false,
  };
}
