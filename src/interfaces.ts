import type { ComponentType } from "react";
import type { Match } from "./matches";
import { skull } from "./skull";
import { SkullGame, Sheet } from "./SkullGame";
type UI = {
  Play: ComponentType<{
    m: Match;
    change: (m: Match, undo?: boolean) => void;
    finish: () => void;
  }>;
  History: ComponentType<{ m: Match }>;
};
export const interfaces = new Map<string, UI>([
  [skull.id, { Play: SkullGame, History: Sheet }],
]);
