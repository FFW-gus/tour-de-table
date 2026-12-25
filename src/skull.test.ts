import { it, expect } from "vitest";
import { create, record } from "./matches";
import { initial, parse } from "./storage";
import { scores, validate } from "./scores";
import { empty, points, problem, skull, writeRow } from "./skull";
import { basic, flip } from "./rules";
it.each([
  [3, 3, 0, 60],
  [3, 1, 0, -20],
  [0, 0, 0, 50],
  [0, 2, 0, -50],
  [2, 2, 30, 70],
  [0, 0, 20, 70],
  [1, 2, 40, -10],
  [0, 1, 30, -50],
])("pari %i plis %i bonus %i", (bid, tricks, bonus, expected) =>
  expect(points(5, { bid, tricks, bonus })).toBe(expected),
);
it("distingue les annonces absentes, les plis annulés et les données impossibles", () => {
  const row = empty(4);
  expect(points(1, row[0])).toBeNull();
  expect(() => validate(create(skull))).toThrow();
  row[0].bid = 2;
  expect(problem(row, 1)).toBeTruthy();
  row[0].bid = 0;
  expect(problem(row, 1)).toBe("");
  row[0].tricks = 1;
  row[1].tricks = 1;
  expect(problem(row, 1)).toBeTruthy();
});
it("clôture à dix, corrige et restaure les détails", () => {
  let m = { ...create(skull), start: 1 };
  const row = empty(4).map(() => ({ bid: 0, tricks: 0, bonus: null }));
  for (let r = 0; r < 10; r++) {
    expect(m.end).toBe(0);
    m = validate(writeRow(m, r, row, true));
    if (!r)
      m = writeRow(m, 0, [{ bid: 1, tricks: 0, bonus: null }, ...row.slice(1)]);
  }
  expect(m.end).toBeTruthy();
  expect(scores(m).totals).toEqual([530, 550, 550, 550]);
  const s = { ...initial(), history: [m] };
  expect(parse(JSON.stringify(s))).toEqual(s);
  m.rounds[0][0] = 42;
  expect(() => parse(JSON.stringify(s))).toThrow();
});
it("relit sans migration une sauvegarde v1 avec profil, partie, préférences et historique", () => {
  const game = {
    ...basic,
    id: "petit",
    name: "Petit",
    negative: true,
    low: true,
  };
  const m = record(create(flip), 2, 40);
  m.start = 10;
  m.inputs[1] = "12";
  const s = {
    version: 1,
    list: true,
    theme: "sombre",
    profiles: m.players,
    games: [game],
    current: m,
    history: [{ ...create(game), rounds: [[1, 0, -5, 9]], start: 1, end: 3 }],
  };
  expect(parse(JSON.stringify(s))).toEqual(s);
  expect(scores(s.history[0]).order).toEqual([2, 1, 0, 3]);
});
it("classe les ex æquo de façon stable sans toucher aux places", () => {
  const m = create(flip),
    names = m.players.slice();
  m.draft = [0, 5, 5, 1];
  expect(scores(m).order).toEqual([1, 2, 3, 0]);
  expect(scores(m).ranks).toEqual([4, 1, 1, 3]);
  expect(m.players).toEqual(names);
});
