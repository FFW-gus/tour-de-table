import type { Match } from "./matches";
import { triggered } from "./rules";
export function scores(m: Match) {
  const totals = m.players.map((_, i) =>
    m.rounds.reduce((sum, r) => sum + r[i]!, m.draft[i] ?? 0),
  );
  const order = totals
    .map((_, i) => i)
    .sort((a, b) => (totals[b] - totals[a]) * (m.game.low ? -1 : 1));
  const leaders = order.filter((i) => totals[i] === totals[order[0]]);
  const complete = !m.draft.includes(null);
  return { totals, leaders, order, complete };
}
export function validate(m: Match, manual = false, now = Date.now()): Match {
  const { complete, leaders, totals } = scores(m);
  if (!complete) throw Error("Manche incomplète");
  const stop =
    manual || m.manual || triggered(m.game, totals, m.rounds.length + 1);
  const won = stop && (m.game.ties || leaders.length === 1);
  return {
    ...m,
    rounds: [...m.rounds, m.draft],
    draft: m.draft.map(() => null),
    inputs: m.inputs.map(() => ""),
    end: won ? now : 0,
    manual: manual || m.manual,
  };
}
