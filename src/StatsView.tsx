import { useState } from "react";
import { Avatar } from "./art";
import type { Match } from "./matches";
import { matchStats } from "./matchStats";

const palette = [
  "#258b71",
  "#d26e48",
  "#6c73c9",
  "#b07839",
  "#aa5698",
  "#2582a4",
  "#b54b62",
  "#668020",
];

export function MatchStats({ m }: { m: Match }) {
  const [selected, select] = useState(-1);
  const { count, series, players } = matchStats(m);
  const order = players.slice().sort((a, b) => a.rank - b.rank);
  const shown = selected < 0 ? order : [players[selected]];
  const chartPlayers = shown.slice(0, 8);
  const values = series.flatMap((row) => chartPlayers.map((p) => row[p.i]));
  const min = Math.min(0, ...values),
    max = Math.max(0, ...values),
    span = max - min || 1;
  const y = (v: number) => 126 - ((v - min) / span) * 107;
  return (
    <div className="match-stats">
      <small>
        {m.end ? "Résultats définitifs" : "Statistiques provisoires"} · {count}{" "}
        manche{count === 1 ? "" : "s"} validée{count === 1 ? "" : "s"}
      </small>
      <label>
        Vue
        <select value={selected} onChange={(e) => select(+e.target.value)}>
          <option value={-1}>Comparaison des joueurs</option>
          {players.map((p) => (
            <option key={p.player.id} value={p.i}>
              {p.player.name}
            </option>
          ))}
        </select>
      </label>
      {count > 0 && (
        <figure className="match-chart">
          <figcaption>Évolution du score cumulé</figcaption>
          <svg
            viewBox="0 0 320 157"
            role="img"
            aria-label="Scores cumulés des joueurs par manche"
          >
            {[...new Set([min, 0, max])].map((v) => (
              <g key={v}>
                <line x1="54" x2="312" y1={y(v)} y2={y(v)} />
                <text x="50" y={y(v) + 4} textAnchor="end">
                  {new Intl.NumberFormat("fr", { notation: "compact" }).format(
                    v,
                  )}
                </text>
              </g>
            ))}
            {chartPlayers.map((p, j) => (
              <polyline
                key={p.player.id}
                fill="none"
                stroke={palette[j]}
                strokeWidth="2.4"
                points={series
                  .map((row, r) =>
                    [54 + (r / count) * 256, y(row[p.i])].join(","),
                  )
                  .join(" ")}
              />
            ))}
            <text x="54" y="146">
              0
            </text>
            <text x="312" y="146" textAnchor="end">
              Manche {count}
            </text>
          </svg>
          <div className="wrap">
            {chartPlayers.map((p, j) => (
              <span key={p.player.id}>
                <i style={{ background: palette[j] }} />
                {p.player.name}
              </span>
            ))}
          </div>
          {shown.length > 8 && (
            <small>
              Les huit premiers sont tracés. Sélectionnez un joueur pour
              afficher sa courbe.
            </small>
          )}
        </figure>
      )}
      {shown.map((p) => (
        <details open={selected >= 0 || p === order[0]} key={p.player.id}>
          <summary>
            <Avatar p={p.player} /> <strong>{p.player.name}</strong>{" "}
            <b>{p.total} pts</b>
          </summary>
          <dl>
            {p.metrics.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
      {m.game.id === "flip" &&
        m.rounds.some(
          (_, r) => !m.busts?.[r]?.every((v) => typeof v === "boolean"),
        ) && (
          <small>
            Les anciennes manches sans distinction entre Bust et zéro ne
            permettent pas de calculer ces indicateurs.
          </small>
        )}
    </div>
  );
}
