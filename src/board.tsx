import { Avatar, Fan } from "./art";
import { Check, Crown, Pencil, Target } from "lucide-react";
import type { Match } from "./matches";
import { engine } from "./engines";
import { scores } from "./scores";
export function Board({
  m,
  list,
  select,
  goal,
  swap,
  active,
}: {
  active: number;
  m: Match;
  list: boolean;
  select: (i: number) => void;
  goal: () => void;
  swap: (a: number, b: number) => void;
}) {
  const { totals, leaders, order, ranks } = scores(m),
    n = m.players.length,
    playing = !!m.start,
    g = m.game;
  const done = m.draft.filter((x) => x !== null).length;
  const center = (
    <div className="center">
      <Fan />
      <h1>Manche {m.rounds.length + 1}</h1>
      <button className="goal" disabled={playing || !!engine(g)} onClick={goal}>
        <Target />
        {g.target
          ? "Objectif " + g.target + " pts"
          : g.limit
            ? g.limit + " manches"
            : "Fin manuelle"}
        {!playing && !engine(g) && <Pencil />}
      </button>
      {playing && (
        <>
          <small>
            {done} / {n} scores saisis
          </small>
          <progress max={n} value={done} />
        </>
      )}
    </div>
  );
  return (
    <div
      className={list ? "roster" : "board count" + n + (n >= 9 ? " many" : "")}
      style={
        { "--extra": Math.max(0, Math.ceil(n / 2) - 3) } as React.CSSProperties
      }
    >
      <div className="felt">{center}</div>
      {(list && playing ? order : m.players.map((_, i) => i)).map((i) => {
        const p = m.players[i];
        const j = m.reverse ? (n - i) % n : i;
        const a = ((j + (n % 2 === 0 ? 0.5 : 0)) * 2 * Math.PI) / n;
        const x = Math.sin(a),
          y = -Math.cos(a);
        const lead = playing && leaders.includes(i) && leaders.length < n;
        const value = m.draft[i];
        return (
          <button
            key={p.id}
            draggable={!playing}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const k = Number(e.dataTransfer.getData("text/plain"));
              if (!playing && m.players[k]) swap(k, i);
            }}
            style={
              {
                "--x": x,
                "--y": y,
                "--row": Math.round(
                  n % 2 ? (j <= n / 2 ? j : n - j) : j < n / 2 ? j : n - 1 - j,
                ),
                "--side": Math.abs(x) < 0.01 ? 0 : Math.sign(x),
              } as React.CSSProperties
            }
            className={
              "seat " + (lead ? "leader " : "") + (active === i ? "active" : "")
            }
            onClick={() => select(i)}
          >
            {list && playing && <span className="rank">{ranks[i]}</span>}
            <Avatar p={p} />
            <span className="info">
              <strong>{p.name}</strong>
              <b
                style={
                  String(totals[i]).length > 4
                    ? { fontSize: "14px", overflowWrap: "anywhere" }
                    : undefined
                }
              >
                {totals[i]} <em>pts</em>
              </b>
            </span>
            {lead && (
              <span className="crown" aria-label="En tête">
                <Crown />
              </span>
            )}
            {!playing ? (
              <Pencil className="pencil" />
            ) : value !== null ? (
              <span className="done">
                <Check />
                {value > 0 ? "+" : ""}
                {value}
              </span>
            ) : (
              <span className="pending">{m.inputs[i] || "—"}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
