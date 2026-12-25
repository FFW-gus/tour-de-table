import type { Match } from "./matches";
import { engine } from "./engines";
import { triggered } from "./rules";
import { expectedRoundTotal, roundTotal } from "./roundTotal";
export function scores(m: Match) {
  const totals = m.players.map((_, i) =>
    m.rounds.reduce((sum, r) => sum + r[i]!, m.draft[i] ?? 0),
  );
  const order = totals
    .map((_, i) => i)
    .sort((a, b) => (totals[b] - totals[a]) * (m.game.low ? -1 : 1));
  const leaders = order.filter((i) => totals[i] === totals[order[0]]);
  const complete = !m.draft.includes(null);
  const ranks = totals.map((v) => 1 + order.findIndex((i) => totals[i] === v));
  return { totals, leaders, order, complete, ranks };
}
export function validate(m: Match, manual = false, now = Date.now()): Match {
  const { complete, leaders, totals } = scores(m);
  if (!complete) throw Error("Manche incomplète");
  const expected = expectedRoundTotal(m.game);
  if (expected !== undefined && !roundTotal(m.draft, expected).valid)
    throw Error(`La manche doit totaliser ${expected} points`);
  const mode = engine(m.game);
  const extra = mode?.advance(m);
  const stop = mode
    ? mode.ends(m, totals)
    : manual || m.manual || triggered(m.game, totals, m.rounds.length + 1);
  const won = stop && (m.game.ties || leaders.length === 1);
  return {
    ...m,
    ...extra,
    ...(m.busts && !won
      ? { busts: [...m.busts, m.players.map(() => null)] }
      : {}),
    rounds: [...m.rounds, m.draft],
    draft: m.draft.map(() => null),
    inputs: m.inputs.map(() => ""),
    end: won ? now : 0,
    manual: !mode && (manual || m.manual),
  };
}
