import { useState } from "react";
import { invalid, type Game } from "./rules";
import { colors, uid, type Player } from "./players";
import { Avatar } from "./art";
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
export function GameForm({
  game,
  submit,
}: {
  game: Game;
  submit: (v: Game) => void;
}) {
  const [g, set] = useState(game),
    [quick, Q] = useState(g.quick.join(", "));
  const number = (
    k: "min" | "max" | "limit" | "target" | "bonus" | "penalty",
    label: string,
  ) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={["bonus", "penalty"].includes(k) ? 0 : 1}
        placeholder="Aucun"
        value={g[k] ?? ""}
        onChange={(e) =>
          set({
            ...g,
            [k]: e.target.value
              ? Number(e.target.value)
              : ["bonus", "penalty"].includes(k)
                ? 0
                : null,
          })
        }
      />
    </label>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const v = {
          ...g,
          name: g.name.trim(),
          id: g.id || uid(),
          quick: quick.trim()
            ? quick
                .trim()
                .split(/[,;\s]+/)
                .map(Number)
            : [],
        };
        if (invalid(v))
          return alert(
            "Vérifiez le nom, les limites (500 joueurs au maximum) et les points. Les valeurs négatives nécessitent leur activation.",
          );
        submit(v);
      }}
    >
      <label>
        Nom du jeu
        <input
          required
          maxLength={40}
          value={g.name}
          onChange={(e) => set({ ...g, name: e.target.value })}
        />
      </label>
      <div className="pair">
        <label>
          Icône
          <select
            value={g.icon}
            onChange={(e) => set({ ...g, icon: e.target.value })}
          >
            {["🎲", "🏆", "🎯", "🃏", "♟️", "🧩", "⭐", "7"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Couleur
          <input
            type="color"
            value={g.color}
            onChange={(e) => set({ ...g, color: e.target.value })}
          />
        </label>
      </div>
      <strong>Fin de partie</strong>
      <small>
        La première limite atteinte par un joueur ou la table déclenche la fin.
        Laissez vide pour terminer manuellement.
      </small>
      <div className="pair">
        {number("target", "Seuil de points")}
        {number("limit", "Manches")}
      </div>
      <label>
        Victoire
        <select
          value={+g.low}
          onChange={(e) => set({ ...g, low: !!+e.target.value })}
        >
          <option value="0">Score le plus élevé</option>
          <option value="1">Score le plus faible</option>
        </select>
      </label>
      <details>
        <summary>Règles avancées</summary>
        <div className="pair">
          {number("min", "Joueurs min.")}
          {number("max", "Joueurs max.")}
        </div>
        <label>
          <input
            type="checkbox"
            checked={g.negative}
            onChange={(e) => set({ ...g, negative: e.target.checked })}
          />{" "}
          Scores négatifs autorisés
        </label>
        <label>
          <input
            type="checkbox"
            checked={g.ties}
            onChange={(e) => set({ ...g, ties: e.target.checked })}
          />{" "}
          Autoriser une égalité finale
        </label>
        <div className="pair">
          {number("bonus", "Bonus (+)")}
          {number("penalty", "Pénalité (−)")}
        </div>
        <label>
          Saisie rapide, séparée par des virgules
          <input
            value={quick}
            placeholder="5, 10, 25"
            onChange={(e) => Q(e.target.value)}
          />
        </label>
      </details>
      <button className="primary">Enregistrer le jeu</button>
    </form>
  );
}
type Props = {
  p: Player;
  profiles: Player[];
  used: string[];
  submit: (p: Player, save: boolean, delta: number) => void;
  remove?: () => void;
  seat?: boolean;
};
export function PlayerForm({ p, profiles, used, submit, remove, seat }: Props) {
  const [v, set] = useState(p),
    [save, S] = useState(!seat || profiles.some((x) => x.id === p.id));
  function send(delta: number) {
    if (v.name.trim()) submit({ ...v, name: v.name.trim() }, save, delta);
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(0);
      }}
    >
      <div className="row">
        <Avatar p={v} />
        <input
          aria-label="Prénom"
          required
          placeholder="Prénom"
          data-focus
          onFocus={(e) => e.target.select()}
          maxLength={24}
          value={v.name}
          onChange={(e) => set({ ...v, name: e.target.value })}
        />
      </div>
      <div className="row">
        {colors.map((color, i) => (
          <button
            type="button"
            className="swatch"
            aria-label={"Couleur " + (i + 1)}
            aria-pressed={v.color === color}
            key={color}
            style={{ background: color }}
            onClick={() => set({ ...v, color })}
          />
        ))}
      </div>
      {seat && (
        <>
          <label>
            <input
              type="checkbox"
              checked={save}
              onChange={(e) => S(e.target.checked)}
            />{" "}
            Enregistrer dans mes joueurs
          </label>
          <div className="wrap">
            {profiles
              .filter((x) => !used.includes(x.id))
              .map((x) => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => submit(x, false, 0)}
                >
                  <Avatar p={x} />
                  {x.name}
                </button>
              ))}
          </div>
          <div className="pair">
            <button type="button" onClick={() => send(-1)}>
              <ArrowLeft />
              Reculer
            </button>
            <button type="button" onClick={() => send(1)}>
              Avancer
              <ArrowRight />
            </button>
          </div>
        </>
      )}
      <button className="primary">Valider</button>
      {remove && (
        <button type="button" className="danger" onClick={remove}>
          <Trash2 />
          {seat ? "Retirer cette place" : "Supprimer le profil"}
        </button>
      )}
    </form>
  );
}
