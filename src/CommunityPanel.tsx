import { useState, useEffect } from "react";
import { Turnstile } from "@marsidev/react-turnstile";
import { GameForm } from "./forms";
import type { Game } from "./rules";
import {
  admin,
  asGame,
  captchaSiteKey,
  communityEnabled,
  communityError,
  contributorReady,
  duplicate,
  ensureContributor,
  isAdmin,
  moderate,
  proposals,
  submitGame,
  validatePublic,
  withdraw,
  type Proposal,
} from "./community";

const statuses = {
  pending: "En attente",
  approved: "Approuvé",
  rejected: "Refusé",
  archived: "Archivé",
};
function Configuration({ game: g }: { game: Game }) {
  return (
    <dl className="community-preview">
      {[
        ["Joueurs", [g.min ?? "libre", g.max ?? "libre"].join(" à ")],
        [
          "Fin",
          [
            g.limit ? g.limit + " manche(s)" : "",
            g.target ? "objectif " + g.target : "",
          ]
            .filter(Boolean)
            .join(" ou ") || "Manuelle",
        ],
        ["Victoire", g.low ? "Score le plus faible" : "Score le plus élevé"],
        ["Égalités", g.ties ? "Autorisées" : "À départager"],
        ["Points négatifs", g.negative ? "Autorisés" : "Interdits"],
        ["Bonus, pénalité", g.bonus + " / " + g.penalty],
        ["Raccourcis", g.quick.join(", ") || "—"],
      ].map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ProposalForm({
  game,
  series,
  done,
}: {
  game: Game;
  series?: string;
  done: () => void;
}) {
  const [ready, R] = useState(false),
    [token, T] = useState(""),
    [busy, B] = useState(false),
    [result, M] = useState(""),
    [captcha, C] = useState(0);
  useEffect(() => {
    if (communityEnabled)
      void contributorReady()
        .then(R)
        .catch(() => {});
  }, []);
  return (
    <div className="community-panel">
      <h3>{game.name}</h3>
      <Configuration game={game} />
      <small>
        Seules les règles ci-dessus sont envoyées. La proposition reste en
        attente de modération.
      </small>
      {!communityEnabled ? (
        <p>
          Le catalogue communautaire reste à activer. Votre jeu privé est
          disponible.
        </p>
      ) : (
        <>
          {!ready && captchaSiteKey && (
            <Turnstile
              key={captcha}
              siteKey={captchaSiteKey}
              onSuccess={T}
              onExpire={() => T("")}
              onError={() => M("La vérification anti-spam n’a pas abouti.")}
              options={{ size: "flexible", language: "fr" }}
            />
          )}
          {!ready && !captchaSiteKey && (
            <small>La vérification anti-spam reste à configurer.</small>
          )}
          <button
            className="primary"
            disabled={busy || (!ready && !token)}
            onClick={async () => {
              B(true);
              M("");
              try {
                validatePublic(game);
                if (
                  (await duplicate(game, series)) &&
                  !confirm(
                    "Un jeu public a un nom ou des règles similaires. Envoyer quand même ?",
                  )
                )
                  return;
                await ensureContributor(token);
                R(true);
                await submitGame(game, series);
                done();
              } catch (e) {
                M(communityError(e));
                T("");
                C((v) => v + 1);
              } finally {
                B(false);
              }
            }}
          >
            Envoyer la proposition
          </button>
        </>
      )}
      {result && <small role="alert">{result}</small>}
    </div>
  );
}
export function CommunityPanel({
  moderating,
  refresh,
}: {
  moderating: boolean;
  refresh: () => void;
}) {
  const [authorized, Z] = useState(!moderating),
    [rows, R] = useState<Proposal[]>([]),
    [revision, V] = useState<Proposal>(),
    [editing, E] = useState<Proposal>(),
    [form, F] = useState<Game>(),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [offset, O] = useState(0),
    [adminCaptchaToken, setAdminCaptchaToken] = useState(""),
    [adminChallenge, setAdminChallenge] = useState(0);
  async function load(page = offset) {
    R(await proposals(moderating, page));
    O(page);
  }
  async function action(run: () => Promise<void>) {
    N("");
    B(true);
    try {
      await run();
    } catch (e) {
      N(communityError(e));
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    if (!communityEnabled) return;
    void action(async () => {
      if (moderating) {
        const ok = await isAdmin();
        Z(ok);
        if (!ok) return;
      }
      await load(0);
    });
  }, []);
  if (!communityEnabled)
    return <p>Le catalogue communautaire reste à activer.</p>;
  const status = (p: Proposal, next: Proposal["status"]) =>
    void action(async () => {
      await moderate(p, next);
      await load();
      refresh();
    });
  return (
    <div className="community-panel">
      {moderating && !authorized ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (busy || (captchaSiteKey && !adminCaptchaToken)) return;
            const el = e.currentTarget,
              values = new FormData(el);
            el.reset();
            void action(async () => {
              try {
                const { error } = await admin!.auth.signInWithPassword({
                  email: String(values.get("email")),
                  password: String(values.get("password")),
                  options: { captchaToken: adminCaptchaToken || undefined },
                });
                if (error) throw Error("Accès réservé");
                if (!(await isAdmin())) {
                  await admin!.auth.signOut({ scope: "local" });
                  throw Error("Accès réservé");
                }
                Z(true);
                await load(0);
              } finally {
                setAdminCaptchaToken("");
                setAdminChallenge((n) => n + 1);
              }
            });
          }}
        >
          <label>
            E-mail
            <input required type="email" name="email" autoComplete="username" />
          </label>
          <label>
            Mot de passe
            <input
              required
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </label>
          {captchaSiteKey && (
            <Turnstile
              key={adminChallenge}
              siteKey={captchaSiteKey}
              onSuccess={setAdminCaptchaToken}
              onExpire={() => setAdminCaptchaToken("")}
              onError={() => {
                setAdminCaptchaToken("");
                N("La vérification anti-spam n’a pas abouti.");
              }}
              options={{ size: "flexible", language: "fr" }}
            />
          )}
          <button
            className="primary"
            disabled={busy || Boolean(captchaSiteKey && !adminCaptchaToken)}
          >
            Connexion administrateur
          </button>
        </form>
      ) : editing ? (
        <>
          <GameForm
            game={asGame(editing)}
            submit={(g) =>
              void action(async () => {
                validatePublic(g);
                await moderate(editing, "pending", g);
                E(undefined);
                await load();
              })
            }
          />
          <button onClick={() => E(undefined)}>Retour</button>
        </>
      ) : revision ? (
        <>
          {form ? (
            <ProposalForm
              game={form}
              series={revision.game_id}
              done={() => {
                V(undefined);
                F(undefined);
                void action(async () => {
                  await load(0);
                  N("Nouvelle version en attente.");
                });
              }}
            />
          ) : (
            <GameForm game={asGame(revision)} submit={F} />
          )}
          <button
            onClick={() => {
              V(undefined);
              F(undefined);
            }}
          >
            Retour
          </button>
        </>
      ) : (
        <>
          {moderating && (
            <button
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  await admin!.auth.signOut({ scope: "local" });
                  Z(false);
                  R([]);
                })
              }
            >
              Se déconnecter
            </button>
          )}
          {rows.length === 0 && !busy && <small>Aucune proposition.</small>}
          {rows.map((p) => (
            <details key={p.id}>
              <summary>
                {p.rules.name} · {statuses[p.status]}
              </summary>
              <Configuration game={asGame(p)} />
              <small>
                <time dateTime={p.created_at}>
                  Créé le {new Date(p.created_at).toLocaleString("fr-FR")}
                </time>
                <time dateTime={p.updated_at}>
                  Modifié le {new Date(p.updated_at).toLocaleString("fr-FR")}
                </time>
              </small>
              {moderating && p.status === "pending" && (
                <>
                  <button disabled={busy} onClick={() => E(p)}>
                    Modifier les règles
                  </button>
                  <div className="row">
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => status(p, "approved")}
                    >
                      Approuver
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => status(p, "rejected")}
                    >
                      Refuser
                    </button>
                  </div>
                </>
              )}
              {moderating && p.status === "approved" && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Retirer ce jeu du catalogue ?"))
                      status(p, "archived");
                  }}
                >
                  Archiver
                </button>
              )}
              {!moderating && p.status === "pending" && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Retirer cette proposition ?"))
                      void action(async () => {
                        await withdraw(p.id);
                        await load();
                      });
                  }}
                >
                  Retirer la proposition
                </button>
              )}
              {!moderating && p.status !== "pending" && (
                <button disabled={busy} onClick={() => V(p)}>
                  Proposer une nouvelle version
                </button>
              )}
            </details>
          ))}
          <div className="row">
            {offset > 0 && (
              <button
                disabled={busy}
                onClick={() => void action(() => load(offset - 20))}
              >
                Précédent
              </button>
            )}
            {rows.length === 20 && (
              <button
                disabled={busy}
                onClick={() => void action(() => load(offset + 20))}
              >
                Suivant
              </button>
            )}
          </div>
        </>
      )}
      {notice && <small role="status">{notice}</small>}
    </div>
  );
}
