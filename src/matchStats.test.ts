import { expect, it } from "vitest";
import { matchStats } from "./matchStats";
import { create, record, reopen } from "./matches";
import { basic, flip } from "./rules";
import { validate } from "./scores";
import { skull, writeRow } from "./skull";
import { initial, parse } from "./storage";

const metric = (m: ReturnType<typeof create>, i: number, k: string) =>
  Object.fromEntries(matchStats(m).players[i].metrics)[k];
it("préserve la distinction Bust, zéro et historique inconnu", () => {
  let m = create({ ...flip, max: 2 });
  m = validate(record(record(m, 0, 0, 0, true), 1, 0));
  expect(metric(m, 0, "Busts")).toBe("1 / 1");
  expect(metric(m, 1, "Série sans Bust")).toBe(1);
  m = record(m, 0, 0, 0);
  expect(metric(m, 0, "Busts")).toBe("0 / 1");
  expect(metric(reopen(m), 0, "Score total")).toBe(0);
  delete m.busts;
  expect(metric(m, 0, "Busts")).toBe("—");
  expect(parse(JSON.stringify({ ...initial(), current: m })).current).toEqual(
    m,
  );
});
it("compte les dépassements et adapte les rangs aux points faibles", () => {
  const m = {
    ...create({ ...basic, max: 2, low: true }),
    rounds: [
      [12, 4],
      [0, 10],
    ],
  };
  expect(metric(m, 0, "Retard rattrapé")).toBe(8);
  expect(metric(m, 0, "Meilleure manche")).toBe(0);
  expect(metric(m, 0, "Position")).toBe(1);
});
it("calcule les paris et les bonus Skull King", () => {
  let m = create({ ...skull, max: 2 });
  m = validate(
    writeRow(
      m,
      0,
      [
        { bid: 0, tricks: 1, bonus: 30 },
        { bid: 0, tricks: 0, bonus: null },
      ],
      true,
    ),
  );
  expect(metric(m, 0, "Paris positifs réussis")).toBe("—");
  expect(metric(m, 0, "Paris à zéro réussis")).toBe("0 / 1");
  expect(metric(m, 0, "Bonus obtenus")).toBe(0);
  expect(metric(m, 1, "Paris réussis")).toBe("1 / 1");
  m = writeRow(m, 0, [
    { bid: 1, tricks: 1, bonus: 30 },
    { bid: 0, tricks: 0, bonus: null },
  ]);
  expect(metric(m, 0, "Score total")).toBe(50);
  expect(metric(m, 0, "Bonus obtenus")).toBe(30);
});
