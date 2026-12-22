import { describe, it, expect } from "vitest";
import { create, record, reopen, type Match } from "./matches";
import { flip, basic } from "./rules";
import { scores, validate } from "./scores";
import { parse, initial } from "./storage";
import { stats } from "./stats";
const start = () => create({ ...flip, max: 2 });
const fill = (m: Match, a: number, b: number) => record(record(m, 1, b), 0, a);
describe("Calcul des scores", () => {
  it("distingue zéro du score absent", () => {
    const m = record(start(), 1, 0);
    expect(m.draft).toEqual([null, 0]);
    expect(() => validate(m)).toThrow();
    expect(() => record(m, 0, -1)).toThrow();
  });
  it("remplace et cumule", () => {
    const m = validate(fill(start(), 10, 4));
    expect(scores(record(fill(m, 25, 0), 0, 50)).totals).toEqual([60, 4]);
  });
  it("ne déclare le vainqueur qu’après validation, poursuit les égalités", () => {
    const a = fill(start(), 200, 200);
    expect(a.end).toBe(0);
    const b = validate(a);
    expect(b.end).toBe(0);
    const c = validate(fill(b, 1, 7));
    expect(c.end).toBeTruthy();
    expect(scores(c).leaders).toEqual([1]);
    expect(stats([c])[0].wins).toBe(1);
  });
  it("corrige une ancienne manche et rouvre la dernière", () => {
    const a = validate(fill(validate(fill(start(), 10, 30)), 2, 3));
    const b = record(a, 0, 45, 0);
    expect(scores(b).totals).toEqual([47, 33]);
    expect(reopen(b).draft).toEqual([2, 3]);
    expect(a.rounds[0][0]).toBe(10);
  });
  it("sépare le seuil de fin du minimum gagnant", () => {
    const a = validate(
      fill(
        create({ ...basic, low: true, negative: true, max: 2, target: 15 }),
        15,
        -3,
      ),
    );
    expect(a.end).toBeTruthy();
    expect(scores(a).leaders).toEqual([1]);
  });
  it("limite de manches, égalité autorisée et fin manuelle", () => {
    expect(
      validate(fill(create({ ...basic, max: 2, limit: 1 }), 1, 1)).end,
    ).toBeTruthy();
    expect(validate(fill(start(), 1, 3), true).end).toBeTruthy();
  });
  it("importe les paramètres, profils et parties sans modifier les anciennes règles", () => {
    const s = initial();
    const g = { ...basic, id: "jeu", name: "Dés", limit: 1, max: 2 };
    s.games.push(g);
    s.current = record(start(), 1, 0);
    s.profiles = s.current.players;
    s.history.push(validate(fill(create(g), 3, 5)));
    g.limit = 8;
    expect(s.history[0].game.limit).toBe(1);
    expect(parse(JSON.stringify(s))).toEqual(s);
    expect(() => parse(JSON.stringify({ ...s, version: 3 }))).toThrow();
    expect(() =>
      parse(JSON.stringify({ ...s, current: { ...s.current, draft: [] } })),
    ).toThrow();
  });
});
