import type { Round } from "./matches";
import type { Game } from "./rules";

const publishedPapayou = "community:242e4e73-765c-44b4-9d01-c6a58f8ad8fe";

export function expectedRoundTotal(game: Game): number | undefined {
  const isPapayou =
    game.id === publishedPapayou ||
    (!game.id.startsWith("community:") &&
      game.name.trim().toLocaleLowerCase("fr") === "papayou");
  return isPapayou ? 250 : undefined;
}

export function roundTotal(row: Round, expected: number) {
  const total = row.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const difference = expected - total;
  const complete = row.every((value) => value !== null);
  return { total, difference, complete, valid: complete && difference === 0 };
}
