import { engine } from "./engines";
import { create, type Match } from "./matches";
import { flip, invalid, type Game } from "./rules";
import type { Group } from "./NewMatch";
import type { Player } from "./players";
export const key = "tour-de-table-v1";
export const initial = () => ({
  version: 1,
  theme: "auto",
  list: false,
  games: [] as Game[],
  profiles: [] as Player[],
  history: [] as Match[],
  current: create(flip),
  recent: [] as Group[],
});
export type State = Omit<ReturnType<typeof initial>, "recent"> & {
  recent?: Group[];
};
const str = (v: unknown) => typeof v === "string";
const color = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
const unique = (a: { id: string }[]) =>
  Array.isArray(a) && new Set(a.map((x) => x.id)).size === a.length;
const player = (p: Player) =>
  str(p.id) && p.id && str(p.name) && p.name.trim() && color(p.color);
const game = (g: Game) =>
  str(g.id) &&
  g.id &&
  str(g.icon) &&
  str(g.name) &&
  color(g.color) &&
  [g.low, g.negative, g.ties].every((x) => typeof x === "boolean") &&
  Array.isArray(g.quick) &&
  !invalid(g);
function marks(m: Match) {
  if (m.busts === undefined) return true;
  const rows = m.end ? m.rounds : [...m.rounds, m.draft];
  return (
    m.game.id === "flip" &&
    Array.isArray(m.busts) &&
    m.busts.length === rows.length &&
    m.busts.every(
      (row, r) =>
        Array.isArray(row) &&
        row.length === m.players.length &&
        row.every(
          (v, i) =>
            v === null ||
            (rows[r][i] !== null &&
              (v === false || (v === true && rows[r][i] === 0))),
        ),
    )
  );
}
function match(m: Match) {
  const n = m.players.length;
  const ok = (x: number | null) =>
    x !== null && Number.isSafeInteger(x) && (m.game.negative || x >= 0);
  return (
    str(m.id) &&
    m.id &&
    typeof m.manual === "boolean" &&
    typeof m.reverse === "boolean" &&
    game(m.game) &&
    n > 0 &&
    unique(m.players) &&
    m.players.every(player) &&
    [m.start, m.end].every((x) => Number.isSafeInteger(x) && x >= 0) &&
    Array.isArray(m.rounds) &&
    m.rounds.every((r) => Array.isArray(r) && r.length === n && r.every(ok)) &&
    Array.isArray(m.draft) &&
    m.draft.length === n &&
    m.draft.every((x) => x === null || ok(x)) &&
    Array.isArray(m.inputs) &&
    m.inputs.length === n &&
    m.inputs.every(str) &&
    marks(m) &&
    (engine(m.game)?.accept(m) ?? m.skull === undefined)
  );
}
export function parse(raw: string): State {
  const s: State = JSON.parse(raw);
  if (
    s.version !== 1 ||
    !["auto", "clair", "sombre"].includes(s.theme) ||
    typeof s.list !== "boolean" ||
    !unique(s.games) ||
    !s.games.every((g) => game(g) && g.id !== "flip" && !engine(g)) ||
    !unique(s.profiles) ||
    !s.profiles.every(player) ||
    !match(s.current) ||
    s.current.end ||
    (s.recent !== undefined &&
      (!Array.isArray(s.recent) ||
        s.recent.length > 5 ||
        !s.recent.every(
          (x) =>
            game(x.game) &&
            unique(x.players) &&
            x.players.length > 0 &&
            x.players.every(player) &&
            typeof x.reverse === "boolean",
        ))) ||
    !unique(s.history) ||
    !s.history.every(
      (m) =>
        match(m) &&
        m.end &&
        m.rounds.length &&
        m.draft.every((x) => x === null),
    )
  )
    throw Error("Format invalide");
  return s;
}
export const save = (s: State) => localStorage.setItem(key, JSON.stringify(s));
export function load() {
  const raw = localStorage.getItem(key);
  return raw ? parse(raw) : initial();
}
