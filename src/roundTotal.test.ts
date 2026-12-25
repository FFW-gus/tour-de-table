import { expect, it } from "vitest";
import { basic, flip } from "./rules";
import { create } from "./matches";
import { validate } from "./scores";
import { expectedRoundTotal, roundTotal } from "./roundTotal";

it("vérifie 250 points à Papayou sans confondre zéro et un score absent", () => {
  const match = create({ ...basic, id: "local", name: "Papayou" });
  expect(roundTotal([0, null, 150, 100], 250)).toMatchObject({
    difference: 0,
    valid: false,
  });
  expect(() => validate({ ...match, draft: [0, 40, 100, 100] })).toThrow("250");
  expect(() => validate({ ...match, draft: [0, 60, 100, 100] })).toThrow("250");
  expect(validate({ ...match, draft: [0, 50, 100, 100] }).rounds[0]).toEqual([
    0, 50, 100, 100,
  ]);
});

it("reconnaît la fiche communautaire et laisse les autres jeux libres", () => {
  expect(
    expectedRoundTotal({
      ...basic,
      id: "community:242e4e73-765c-44b4-9d01-c6a58f8ad8fe",
      name: "Papayou",
    }),
  ).toBe(250);
  expect(expectedRoundTotal(flip)).toBeUndefined();
  expect(validate({ ...create(flip), draft: [2, 0, 5, 6] }).rounds).toEqual([
    [2, 0, 5, 6],
  ]);
});
