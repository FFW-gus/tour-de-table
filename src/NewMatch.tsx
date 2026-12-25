import { useState, useLayoutEffect, useRef } from "react";
import { Minus, Plus, ChevronDown } from "lucide-react";
import { Avatar } from "./art";
import { guest, type Player } from "./players";
import type { Game } from "./rules";

export type Group = { game: Game; players: Player[]; reverse: boolean };
export function NewMatch({
  game,
  group,
  profiles,
  selectGame,
  manual,
  start,
}: {
  game: Game;
  group: Player[];
  profiles: Player[];
  selectGame: () => void;
  manual: (players: Player[]) => void;
  start: (players: Player[]) => void;
}) {
  const [step, S] = useState(0);
  const [players, P] = useState(group);
  const [suggest, A] = useState(-1);
  const fields = useRef<(HTMLInputElement | null)[]>([]);
  useLayoutEffect(() => {
    if (step === 1) fields.current[0]?.focus({ preventScroll: true });
  }, [step]);
  const ready = players.every((p) => p.name.trim());
  const apply = (i: number, p: Player) =>
    P((list) => list.map((v, k) => (k === i ? p : v)));
  const names = () =>
    players.map((p) => ({
      ...p,
      name: p.name.trim() || guest(players.indexOf(p)).name,
    }));
  const next = (i: number) => {
    const field = fields.current[i + 1];
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "nearest" });
  };
  return step === 0 ? (
    <>
      <button onClick={selectGame}>
        {game.name}
        <ChevronDown />
      </button>
      <div className="row">
        <button
          aria-label="Diminuer le nombre"
          disabled={players.length <= (game.min || 1)}
          onClick={() => P(players.slice(0, -1))}
        >
          <Minus />
        </button>
        <strong>{players.length} joueurs</strong>
        <button
          aria-label="Augmenter le nombre"
          disabled={players.length >= (game.max || 500)}
          onClick={() => P([...players, guest(players.length)])}
        >
          <Plus />
        </button>
      </div>
      <button className="primary" onClick={() => S(1)}>
        Saisir les prénoms
      </button>
      <button onClick={() => manual(names())}>Configurer sur la table</button>
    </>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) start(names());
      }}
    >
      <small>
        Dans l’ordre autour de la table. Pour déplacer un joueur, ouvrez la
        configuration manuelle.
      </small>
      {players.map((p, i) => {
        const matches = profiles
          .filter(
            (v) =>
              !players.some((x, k) => k !== i && x.id === v.id) &&
              (!p.name ||
                /^Joueur \d+$/.test(p.name) ||
                v.name
                  .toLocaleLowerCase()
                  .includes(p.name.toLocaleLowerCase())),
          )
          .slice(0, 5);
        return (
          <div className="name-row" key={i}>
            <div className="row">
              <Avatar p={p} />
              <input
                ref={(el) => {
                  fields.current[i] = el;
                }}
                value={p.name}
                aria-label={"Prénom " + (i + 1)}
                maxLength={24}
                autoComplete="off"
                enterKeyHint={i === players.length - 1 ? "done" : "next"}
                onFocus={(e) => {
                  A(i);
                  e.target.select();
                }}
                onChange={(e) =>
                  apply(i, {
                    ...(profiles.some((v) => v.id === p.id) ? guest(i) : p),
                    name: e.target.value,
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" && i < players.length - 1) {
                    e.preventDefault();
                    next(i);
                  }
                }}
              />
            </div>
            {suggest === i && matches.length > 0 && (
              <div className="wrap">
                {matches.map((v) => (
                  <button
                    type="button"
                    key={v.id}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => {
                      apply(i, v);
                      next(i);
                    }}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <button className="primary" disabled={!ready}>
        Lancer la partie
      </button>
      <div className="row">
        <button type="button" onClick={() => S(0)}>
          Retour
        </button>
        <button type="button" onClick={() => manual(names())}>
          Configurer sur la table
        </button>
      </div>
    </form>
  );
}
