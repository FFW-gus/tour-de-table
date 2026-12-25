import { useState } from "react";
import { Anchor, BookOpen, Trophy, Check, Undo2 } from "lucide-react";
import { Avatar } from "./art";
import { Modal } from "./Modal";
import type { Match } from "./matches";
import { scores } from "./scores";
import { problem, points, writeRow, type Cell } from "./skull";

const labels = { bid: "Pari", tricks: "Plis", bonus: "Bonus" };
const signed = (v: number | null) =>
  v === null ? "—" : (v > 0 ? "+" : "") + v;
function Field({
  field,
  name,
  value,
  set,
  max,
  focus = false,
}: {
  field: keyof Cell;
  name: string;
  value: number | null;
  set: (v: number | null) => void;
  max: number;
  focus?: boolean;
}) {
  return (
    <input
      data-focus={focus || undefined}
      aria-label={labels[field] + " · " + name}
      inputMode="numeric"
      autoComplete="off"
      placeholder={field === "bonus" ? "0" : "—"}
      value={value ?? ""}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.currentTarget.value;
        if (t === "" || (/^\d+$/.test(t) && +t <= max))
          set(t === "" ? null : +t);
      }}
    />
  );
}
function Gain({ value }: { value: number | null }) {
  return (
    <b className={value === null ? "" : value < 0 ? "loss" : "gain"}>
      {signed(value)}
    </b>
  );
}
type Change = (m: Match, undo?: boolean) => void;
export function Sheet({ m, change }: { m: Match; change?: Change }) {
  const { totals } = scores(m),
    [edit, E] = useState<{ r: number; i: number; c: Cell } | null>(null);
  const rows = m.skull!.rows;
  const corrected = edit
    ? rows[edit.r].map((c, i) => (i === edit.i ? edit.c : c))
    : [];
  const warning = edit ? problem(corrected, edit.r + 1) : "";
  return (
    <div className="sheet">
      <small>
        Pari / plis · points{" "}
        {change ? "· Touchez une case validée pour la corriger." : ""}
      </small>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Manche</th>
              {m.players.map((p) => (
                <th key={p.id}>{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 10 }, (_, r) => (
              <tr key={r}>
                <th>{r + 1}</th>
                {m.players.map((p, i) => {
                  const c = rows[r]?.[i];
                  return (
                    <td key={p.id}>
                      {!c ? (
                        "—"
                      ) : (
                        <button
                          disabled={r >= m.rounds.length}
                          aria-label={p.name + " · manche " + (r + 1)}
                          onClick={() => E({ r, i, c })}
                        >
                          <span>
                            {c.bid ?? "—"} / {c.tricks ?? "—"}
                          </span>
                          <Gain value={m.rounds[r]?.[i] ?? m.draft[i]} />
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>Total</th>
              {totals.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      {edit && (
        <Modal
          compact
          title={m.players[edit.i].name + " · M" + (edit.r + 1)}
          close={() => E(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!change || warning || points(edit.r + 1, edit.c) === null)
                return;
              change(writeRow(m, edit.r, corrected), true);
              E(null);
            }}
          >
            <div className="trio">
              {(["bid", "tricks", "bonus"] as const).map((f) => (
                <label key={f}>
                  {labels[f]}
                  {change ? (
                    <Field
                      name={m.players[edit.i].name}
                      field={f}
                      focus={f === "bid"}
                      max={f === "bonus" ? 999999 : edit.r + 1}
                      value={edit.c[f]}
                      set={(v) => E({ ...edit, c: { ...edit.c, [f]: v } })}
                    />
                  ) : (
                    <b>{edit.c[f] ?? 0}</b>
                  )}
                </label>
              ))}
            </div>
            <small>
              {warning ||
                "Points calculés " +
                  signed(points(edit.r + 1, edit.c)) +
                  (edit.c.bonus && edit.c.bid !== edit.c.tricks
                    ? " · bonus ignoré"
                    : "")}
            </small>
            <div className="row">
              <button type="button" onClick={() => E(null)}>
                {change ? "Annuler" : "Fermer"}
              </button>
              {change && (
                <button
                  className="primary grow"
                  disabled={!!warning || points(edit.r + 1, edit.c) === null}
                >
                  Corriger
                </button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
export function SkullGame({
  m,
  change,
  finish,
}: {
  m: Match;
  change: Change;
  finish: () => void;
}) {
  const [view, V] = useState(0);
  const { order, ranks, totals, complete } = scores(m),
    r = m.rounds.length,
    cards = r + 1,
    log = m.skull!,
    row = log.rows[r],
    results = log.results;
  const warning = results ? problem(row, cards) : "";
  function field(i: number, f: keyof Cell) {
    return (
      <Field
        field={f}
        value={row[i][f]}
        name={m.players[i].name}
        max={f === "bonus" ? 999999 : cards}
        set={(v) => {
          const next = row.map((c, k) => (k === i ? { ...c, [f]: v } : c));
          change(writeRow(m, r, next), true);
        }}
      />
    );
  }
  return (
    <div className="skull">
      <div className="tabs">
        {[results ? "Résultats" : "Annonces", "Feuille", "Classement"].map(
          (name, k) => (
            <button key={k} aria-pressed={view === k} onClick={() => V(k)}>
              {k === 1 ? <BookOpen /> : k === 2 ? <Trophy /> : <Anchor />}
              {name}
            </button>
          ),
        )}
      </div>
      {m.players.length === 8 && r === 0 && (
        <small>
          À huit, vérifiez que le paquet permet de distribuer les dix cartes
          prévues à chacun.
        </small>
      )}
      <div className="banner">
        <Anchor />
        <h2>Manche {cards} / 10</h2>
        <strong>
          {cards} carte{cards > 1 ? "s" : ""}
        </strong>
      </div>
      {view === 1 ? (
        <Sheet m={m} change={change} />
      ) : view === 2 ? (
        <div className="standings">
          {order.map((i) => (
            <div className="row" key={i}>
              <b>{ranks[i]}</b>
              <Avatar p={m.players[i]} />
              <strong className="grow">{m.players[i].name}</strong>
              {ranks[i] === 1 && <Trophy />}
              {totals[i]} pts
            </div>
          ))}
        </div>
      ) : (
        <>
          <small>
            {results
              ? "Butin · ajoutez le bonus seulement si les deux alliés ont réussi leur pari. Les plis annulés peuvent rester sans gagnant."
              : "Annoncez de 0 à " +
                cards +
                " pli" +
                (cards > 1 ? "s" : "") +
                " par joueur."}
          </small>
          <table className={results ? "results" : "bids"}>
            <thead>
              <tr>
                <th>Joueur</th>
                <th>Pari</th>
                {results && (
                  <>
                    <th>Plis</th>
                    <th>Bonus</th>
                    <th>Pts</th>
                  </>
                )}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {m.players.map((p, i) => (
                <tr key={p.id}>
                  <td>
                    <div>
                      <Avatar p={p} />
                      <strong>{p.name}</strong>
                    </div>
                  </td>
                  <td>{results ? row[i].bid : field(i, "bid")}</td>
                  {results && (
                    <>
                      <td>{field(i, "tricks")}</td>
                      <td>{field(i, "bonus")}</td>
                      <td>
                        <Gain value={m.draft[i]} />
                      </td>
                    </>
                  )}
                  <td>{totals[i]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {results &&
            row.some(
              (c) => c.bonus && c.tricks !== null && c.tricks !== c.bid,
            ) && <small>Bonus ignorés pour les paris manqués.</small>}
          {warning && (
            <strong role="alert" className="loss">
              {warning}
            </strong>
          )}
          {results ? (
            <div className="row">
              <button onClick={() => change(writeRow(m, r, row, false), true)}>
                <Undo2 />
                Paris
              </button>
              <button
                className="primary grow"
                disabled={!complete || !!warning}
                onClick={finish}
              >
                Valider la manche
              </button>
            </div>
          ) : (
            <button
              className="primary"
              disabled={row.some((c) => c.bid === null || c.bid > cards)}
              onClick={() => change(writeRow(m, r, row, true), true)}
            >
              Valider les paris
              <Check />
            </button>
          )}
          {r > 0 && (
            <button
              onClick={() => {
                if (
                  confirm(
                    "Rouvrir la dernière manche et remplacer les saisies en cours ?",
                  )
                )
                  change(
                    {
                      ...m,
                      rounds: m.rounds.slice(0, -1),
                      draft: m.rounds[r - 1],
                      skull: { results: true, rows: log.rows.slice(0, -1) },
                    },
                    true,
                  );
              }}
            >
              Annuler la dernière manche
            </button>
          )}
        </>
      )}
    </div>
  );
}
