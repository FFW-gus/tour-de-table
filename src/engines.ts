import type { Match } from "./matches";
import { flip, type Game } from "./rules";
import { advance, checkLog, empty, skull } from "./skull";

// Les jeux à saisie directe utilisent le calcul commun. Un moteur spécialisé
// conserve ses propres détails en plus des points de chaque manche.
export interface Engine {
  game: Game;
  init: (players: number) => Partial<Match>;
  accept: (m: Match) => boolean;
  advance: (m: Match) => Partial<Match>;
  ends: (m: Match, totals: number[]) => boolean;
}
const engines: Engine[] = [
  {
    game: skull,
    init: (n) => ({ skull: { results: false, rows: [empty(n)] } }),
    accept: checkLog,
    advance: (m) => ({ skull: advance(m) }),
    ends: (m) => m.rounds.length + 1 === 10,
  },
];
export const engine = (g: Game) => engines.find((x) => x.game.id === g.id);
export const builtins = [flip, ...engines.map((x) => x.game)];
