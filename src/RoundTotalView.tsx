import { useState } from "react";
import { roundTotal } from "./roundTotal";
import type { Match, Round } from "./matches";

export function RoundTotalStatus({
  row,
  expected,
}: {
  row: Round;
  expected: number;
}) {
  const { total, difference, complete, valid } = roundTotal(row, expected);
  const mismatch = (complete && !valid) || difference < 0;
  return (
    <p className="round-total" role="status">
      <strong className={mismatch ? "loss" : valid ? "gain" : ""}>
        {total} / {expected} pts distribués
      </strong>
      {difference < 0 && (
        <>
          {" "}
          · {-difference} {difference === -1 ? "pt" : "pts"} en trop
        </>
      )}
      {complete && difference > 0 && (
        <>
          {" "}
          · Il manque {difference} {difference === 1 ? "pt" : "pts"}
        </>
      )}
    </p>
  );
}

export function EditRoundTotal({
  match,
  index,
  expected,
  save,
  cancel,
}: {
  match: Match;
  index: number;
  expected: number;
  save: (row: Round) => void;
  cancel: () => void;
}) {
  const [values, setValues] = useState(match.rounds[index].map(String));
  const row = values.map((value) =>
    /^-?\d{1,9}$/.test(value) && (match.game.negative || Number(value) >= 0)
      ? Number(value)
      : null,
  );
  const { valid } = roundTotal(row, expected);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) save(row);
      }}
    >
      <RoundTotalStatus row={row} expected={expected} />
      {match.players.map((player, i) => (
        <label key={player.id}>
          {player.name}
          <input
            data-focus={i === 0 || undefined}
            inputMode="numeric"
            value={values[i]}
            onChange={(event) => {
              const value = event.target.value;
              const allowed = match.game.negative ? /^-?\d{0,9}$/ : /^\d{0,9}$/;
              if (allowed.test(value)) {
                setValues(values.map((old, j) => (j === i ? value : old)));
              }
            }}
          />
        </label>
      ))}
      <div className="row">
        <button type="button" onClick={cancel}>
          Annuler
        </button>
        <button className="primary grow" disabled={!valid}>
          Enregistrer les scores
        </button>
      </div>
    </form>
  );
}
