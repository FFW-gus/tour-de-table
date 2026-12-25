import { createRoot } from "react-dom/client";
import { useState, useEffect, type ReactNode } from "react";
import { registerSW } from "virtual:pwa-register";
import "@fontsource/nunito-sans/latin-600.css";
import "@fontsource/nunito-sans/latin-800.css";
import "@fontsource/fraunces/latin-700.css";
import "./style.css";
import {
  ArrowRight,
  Plus,
  Minus,
  RotateCw,
  RotateCcw,
  List,
  History,
  Settings,
  Users,
  ChevronDown,
  Undo2,
  Trash2,
  Copy,
  Pencil,
  Trophy,
  Check,
  Ellipsis,
  BookOpen,
  House,
  Download,
  Upload,
  Spade,
} from "lucide-react";
import { load, parse, save, type State } from "./storage";
import { create, resize, record, reopen, type Match } from "./matches";
import { scores, validate } from "./scores";
import { basic, flip, type Game } from "./rules";
import { guest, uid, type Player } from "./players";
import { stats } from "./stats";
import { Modal } from "./Modal";
import { builtins, engine } from "./engines";
import { interfaces } from "./interfaces";
import "./update.css";
import "./features.css";
import { NewMatch, type Group } from "./NewMatch";
import { MatchStats } from "./StatsView";
import { cachedGames, fetchGames, communityEnabled } from "./community";
import { CommunityPanel, ProposalForm } from "./CommunityPanel";
import { Board } from "./board";
import { Avatar } from "./art";
import { GameForm, PlayerForm } from "./forms";
import { Home } from "./Home";
import { expectedRoundTotal, roundTotal } from "./roundTotal";
import { EditRoundTotal, RoundTotalStatus } from "./RoundTotalView";

const update: (reload?: boolean) => Promise<void> =
  location.protocol === "file:"
    ? async () => {}
    : registerSW({
        onRegisteredSW(_, reg) {
          if (!reg) return;
          document.addEventListener("visibilitychange", () => {
            if (!document.hidden && navigator.onLine)
              reg.update().catch(() => {});
          });
        },
        onNeedRefresh() {
          if (
            confirm("Mise à jour disponible. Recharger la partie sauvegardée ?")
          )
            update(true);
        },
      });
const duration = (m: Match) =>
  Math.max(1, Math.round((m.end - m.start) / 60000)) + " min";
const date = (m: Match) =>
  new Date(m.start).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
function Ranking({ m }: { m: Match }) {
  const { totals, leaders, order } = scores(m);
  return (
    <>
      <div className="win">
        <Trophy />
        <h2>
          {leaders.length > 1
            ? "Égalité"
            : m.players[leaders[0]].name + " gagne !"}
        </h2>
        {m.game.name} · {duration(m)} · {date(m)}
      </div>
      {order.map((i) => (
        <div key={i} className="row">
          <b>{1 + order.findIndex((k) => totals[k] === totals[i])}</b>
          <Avatar p={m.players[i]} />
          <strong className="grow">{m.players[i].name}</strong>
          {totals[i]} pts
        </div>
      ))}
    </>
  );
}
function Rounds({
  m,
  edit,
  editRound,
}: {
  m: Match;
  edit?: (i: number, r: number) => void;
  editRound?: (r: number) => void;
}) {
  return (
    <>
      {m.rounds.map((row, r) => (
        <details key={r}>
          <summary>Manche {r + 1}</summary>
          {row.map((v, i) => (
            <button
              key={i}
              disabled={!edit || !!editRound}
              onClick={() => edit?.(i, r)}
            >
              {m.players[i].name}
              <span className="grow" />
              {v} pts {edit && !editRound && <Pencil />}
            </button>
          ))}
          {editRound && (
            <button onClick={() => editRound(r)}>
              <Pencil /> Corriger la manche
            </button>
          )}
        </details>
      ))}
    </>
  );
}
function App() {
  const [s, set] = useState(load),
    [page, P] = useState(""),
    [i, I] = useState(0),
    [r, R] = useState(0),
    [old, O] = useState(""),
    [profile, F] = useState<Player>(guest(0)),
    [game, G] = useState(basic),
    [filter, L] = useState(""),
    [past, U] = useState<Match[]>([]),
    [error, E] = useState(false);
  const [publicGames, setPublicGames] = useState(cachedGames);
  const [catalogUnavailable, setCatalogUnavailable] = useState(false);
  const [query, search] = useState("");
  const [candidate, setCandidate] = useState<Match>();
  const [atTable, setAtTable] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [atTable]);
  function refreshCatalog() {
    if (communityEnabled)
      void fetchGames()
        .then((games) => {
          setPublicGames(games);
          setCatalogUnavailable(false);
        })
        .catch(() => setCatalogUnavailable(true));
  }
  useEffect(() => {
    refreshCatalog();
    window.addEventListener("online", refreshCatalog);
    return () => window.removeEventListener("online", refreshCatalog);
  }, []);
  const m = s.current,
    g = m.game,
    ps = m.players,
    n = ps.length,
    playing = !!m.start,
    { totals, complete } = scores(m),
    p = ps[i],
    previous = r < m.rounds.length,
    entry = previous ? old : m.inputs[i],
    canRemove = n > (g.min || 1);
  const expected = expectedRoundTotal(g);
  const canValidate =
    complete && (expected === undefined || roundTotal(m.draft, expected).valid);
  const close = () => P("");
  function commit(changes: Partial<State>) {
    const next = { ...s, ...changes };
    try {
      save(next);
      E(false);
    } catch {
      E(true);
    }
    set(next);
  }
  function change(current: Match, undo = false) {
    if (undo) U([...past.slice(-49), m]);
    commit({ current });
    close();
  }
  function setup(
    game: Game,
    players?: Player[],
    reverse = false,
    openTable = true,
  ) {
    if (
      playing &&
      !confirm("Remplacer la partie en cours et perdre ses scores ?")
    )
      return;
    U([]);
    change(create(game, players, reverse));
    setAtTable(openTable);
  }
  const recent = s.recent?.length
    ? s.recent
    : s.history
        .slice(0, 5)
        .map((x) => ({ game: x.game, players: x.players, reverse: x.reverse }));
  function launch(group: Group) {
    if (
      playing &&
      !confirm("Remplacer la partie en cours et perdre ses scores ?")
    )
      return;
    const signature = (x: Group) =>
      JSON.stringify([
        x.game.id,
        x.reverse,
        x.players.map((p) => [p.id, p.name, p.color]),
      ]);
    U([]);
    commit({
      current: {
        ...create(group.game, group.players, group.reverse),
        start: Date.now(),
      },
      recent: [
        group,
        ...recent.filter((x) => signature(x) !== signature(group)),
      ].slice(0, 5),
    });
    close();
    setAtTable(true);
  }
  function pickGame() {
    search("");
    refreshCatalog();
    P("pick");
  }
  function availablePlayers(game: Game) {
    return ps.length >= (game.min ?? 1) && ps.length <= (game.max ?? Infinity)
      ? ps
      : undefined;
  }
  function chooseGame(game: Game) {
    setCandidate(
      create(
        game.id === g.id && !playing ? g : game,
        availablePlayers(game),
        m.reverse,
      ),
    );
    P("wizard");
  }
  function swap(a: number, b: number) {
    const players = ps.slice();
    [players[a], players[b]] = [players[b], players[a]];
    change({ ...m, players });
  }
  function select(k: number, row = m.rounds.length) {
    I(k);
    R(row);
    if (playing) {
      O(String(m.rounds[row]?.[k] ?? ""));
      const inputs = m.inputs.slice();
      if (!inputs[k] && m.draft[k] !== null) inputs[k] = String(m.draft[k]);
      commit({ current: { ...m, inputs } });
    } else F(ps[k]);
    P(playing ? "score" : "seat");
  }
  function input(v: string) {
    if (!(g.negative ? /^-?\d{0,9}$/ : /^\d{0,9}$/).test(v)) return;
    if (previous) return O(v);
    const inputs = m.inputs.slice();
    inputs[i] = v;
    commit({ current: { ...m, inputs } });
  }
  function point(v: string, bust = false) {
    if (
      !/^-?\d+$/.test(v) ||
      !Number.isSafeInteger(+v) ||
      (!g.negative && +v < 0)
    )
      return alert("Score invalide");
    const next = record(m, i, +v, r, bust);
    change(next, true);
    if (previous) P("rounds");
  }
  function finish(manual = false) {
    if (!canValidate) return;
    if (
      m.inputs.some((x, k) => x && x !== String(m.draft[k])) &&
      !confirm(
        "Ignorer les corrections non validées et conserver les points affichés ?",
      )
    )
      return;
    const next = validate(m, manual);
    if (next.end) {
      U([]);
      commit({
        history: [next, ...s.history],
        current: create(g, ps, m.reverse),
      });
      I(0);
      setAtTable(false);
      P("winner");
    } else {
      change(next, true);
      if (
        next.manual ||
        (g.target && Math.max(...totals) >= g.target) ||
        (g.limit && next.rounds.length >= g.limit)
      )
        alert("Égalité en tête. Tous les joueurs continuent.");
    }
  }
  function remove(k: number) {
    if (canRemove && confirm("Retirer " + ps[k].name + " de la table ?"))
      change(
        resize(
          m,
          ps.filter((_, j) => k !== j),
        ),
      );
  }
  function editGame(v: Game) {
    G(v);
    P("game");
  }
  function saveGame(v: Game) {
    const games = [...s.games.filter((x) => x.id !== v.id), v];
    commit({
      games,
      ...(!playing && g.id === v.id ? { current: create(v) } : {}),
    });
    search("");
    P("catalog");
  }
  const isPublic = (x: Game) => x.id.startsWith("community:");
  const games = [...builtins, ...publicGames, ...s.games];
  const catalog = (
    <div className="community-panel game-catalog">
      {games.length >= 8 && (
        <input
          type="search"
          aria-label="Rechercher un jeu"
          placeholder="Rechercher un jeu"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      {catalogUnavailable && (
        <small>
          Catalogue communautaire indisponible. Les jeux en cache restent
          accessibles.
        </small>
      )}
      {games
        .filter(
          (x) =>
            games.length < 8 ||
            x.name
              .toLocaleLowerCase()
              .includes(query.trim().toLocaleLowerCase()),
        )
        .map((x) => (
          <div className="row" key={x.id}>
            <button
              className="grow start"
              onClick={() => {
                if (!atTable || page === "pick") chooseGame(x);
                else setup(x, availablePlayers(x), m.reverse);
              }}
            >
              <span className="badge" style={{ background: x.color }}>
                {x.icon}
              </span>
              <span>
                {x.name}
                {isPublic(x) && <small>Communautaire</small>}
              </span>
            </button>
            {x.id !== "flip" && !engine(x) && !isPublic(x) && (
              <button aria-label="Modifier" onClick={() => editGame(x)}>
                <Pencil />
              </button>
            )}
            {s.games.some((game) => game.id === x.id) && (
              <button
                aria-label={"Proposer " + x.name}
                onClick={() => {
                  G(x);
                  P("propose");
                }}
              >
                <Upload />
              </button>
            )}
            <button
              hidden={!!engine(x)}
              aria-label="Dupliquer"
              onClick={() =>
                editGame({ ...x, id: "", name: x.name + " (copie)" })
              }
            >
              <Copy />
            </button>
            {x.id !== "flip" && !engine(x) && !isPublic(x) && (
              <button
                aria-label="Supprimer"
                onClick={() => {
                  if (confirm("Supprimer ce jeu du catalogue ?"))
                    commit({
                      games: s.games.filter((a) => a.id !== x.id),
                      ...(!playing && g.id === x.id
                        ? { current: create(flip) }
                        : {}),
                    });
                }}
              >
                <Trash2 />
              </button>
            )}
          </div>
        ))}
      <button onClick={() => editGame(basic)}>
        <Plus />
        Créer un jeu
      </button>
      {communityEnabled && (
        <button onClick={() => P("proposals")}>Mes propositions</button>
      )}
    </div>
  );
  const home = () => {
    setAtTable(false);
    close();
  };
  const resume = () => {
    if (!playing) return;
    setAtTable(true);
    close();
  };
  const modal = (title: string, content: ReactNode) => (
    <Modal compact={page === "score"} key={page} title={title} close={close}>
      {content}
    </Modal>
  );
  const history = s.history.filter((x) => !filter || x.game.id === filter);
  const saved = s.history[i];
  const Play = interfaces.get(g.id)?.Play,
    HistoryView = saved && interfaces.get(saved.game.id)?.History;
  return (
    <div className="app" data-theme={s.theme}>
      <header className={atTable ? undefined : "home-header"}>
        <nav>
          <button className="brand" onClick={home}>
            <span className="mark">
              <Spade />
            </span>
            Tour de Table
          </button>
          {(!atTable || !playing) && (
            <button aria-label="Joueurs" onClick={() => P("profiles")}>
              <Users />
              <span>Joueurs</span>
            </button>
          )}
          <button
            aria-label="Historique"
            onClick={() => {
              L("");
              P("history");
            }}
          >
            <History />
            <span>Historique</span>
          </button>
          <button aria-label="Paramètres" onClick={() => P("settings")}>
            <Settings />
          </button>
          {atTable && playing && (
            <button
              aria-label="Annuler"
              disabled={!past.length}
              onClick={() => {
                if (confirm("Annuler la dernière action ?")) {
                  change(past.at(-1)!);
                  U(past.slice(0, -1));
                }
              }}
            >
              <Undo2 />
            </button>
          )}
        </nav>
      </header>
      {error && (
        <aside>
          Échec de sauvegarde locale. Exportez vos données avant de quitter.
        </aside>
      )}
      {!atTable ? (
        <Home
          games={games}
          current={playing ? m : undefined}
          recent={recent[0]}
          openCatalog={pickGame}
          choose={chooseGame}
          resume={resume}
          replay={launch}
          createGame={() => editGame(basic)}
        />
      ) : (
        <main>
          <div className="toolbar">
            <button
              className="title"
              onClick={() => {
                search("");
                if (!playing) refreshCatalog();
                P(playing ? "menu" : "catalog");
              }}
            >
              <span className="badge" style={{ background: g.color }}>
                {g.icon}
              </span>
              {g.name}
              {playing ? <Ellipsis /> : <ChevronDown />}
            </button>
            {!(playing && Play) && (
              <div className="tabs">
                {[false, true].map((list) => (
                  <button
                    key={+list}
                    aria-pressed={s.list === list}
                    onClick={() => commit({ list })}
                  >
                    {list ? <List /> : <span className="oval" />}
                    {list ? "Liste" : "Table"}
                  </button>
                ))}
              </div>
            )}
          </div>
          {playing && Play ? (
            <Play key={m.id} m={m} change={change} finish={() => finish()} />
          ) : (
            <>
              <Board
                active={page === "score" || page === "seat" ? i : -1}
                m={m}
                list={s.list}
                select={select}
                goal={() => P("goal")}
                swap={swap}
              />
              {playing && expected !== undefined && (
                <RoundTotalStatus row={m.draft} expected={expected} />
              )}
              <footer>
                {!playing ? (
                  <>
                    <div className="controls">
                      <div className="counter">
                        <button
                          aria-label="Retirer une place"
                          disabled={!canRemove}
                          onClick={() => remove(n - 1)}
                        >
                          <Minus />
                        </button>
                        {n} joueur{n > 1 ? "s" : ""}
                        <button
                          aria-label="Ajouter une place"
                          disabled={!!g.max && n >= g.max}
                          onClick={() => {
                            let k = n;
                            while (ps.some((x) => x.name === guest(k).name))
                              k++;
                            change(resize(m, [...ps, guest(k)]));
                          }}
                        >
                          <Plus />
                        </button>
                      </div>
                      <button
                        onClick={() => change({ ...m, reverse: !m.reverse })}
                      >
                        {m.reverse ? <RotateCcw /> : <RotateCw />}
                        {m.reverse ? "Antihoraire" : "Horaire"}
                      </button>
                    </div>
                    <button className="primary" onClick={pickGame}>
                      Nouvelle partie
                      <ArrowRight />
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => P("rounds")}>
                      <BookOpen />
                      Manches
                    </button>
                    {complete ? (
                      <>
                        {g.id !== "flip" && !Play && (
                          <button
                            disabled={!canValidate}
                            onClick={() =>
                              confirm("Terminer après cette manche ?") &&
                              finish(true)
                            }
                          >
                            Terminer
                          </button>
                        )}
                        <button
                          className="primary"
                          disabled={!canValidate}
                          onClick={() => finish()}
                        >
                          Valider la manche
                          <Check />
                        </button>
                      </>
                    ) : (
                      <button onClick={() => P("menu")}>
                        <Ellipsis />
                        Options
                      </button>
                    )}
                  </>
                )}
              </footer>
            </>
          )}
          {playing && (
            <div className="links">
              <button onClick={() => P("live-stats")}>Statistiques</button>
            </div>
          )}
          {!playing && (
            <div className="links">
              <button onClick={() => launch(m)}>Lancer sur la table</button>
              <button onClick={() => editGame(basic)}>
                <Plus />
                Créer un jeu
              </button>
              {recent.length > 0 && (
                <button onClick={() => launch(recent[0])}>
                  Rejouer avec les mêmes joueurs
                </button>
              )}
            </div>
          )}
        </main>
      )}
      {(page === "catalog" || page === "pick") &&
        modal(
          "Choisir un jeu",
          <>
            {catalog}
            {page === "pick" && recent.length > 0 && (
              <details>
                <summary>Groupes récents</summary>
                {recent.map((group, j) => (
                  <button key={j} onClick={() => launch(group)}>
                    {group.game.name} ·{" "}
                    {group.players.map((p) => p.name).join(", ")}
                  </button>
                ))}
              </details>
            )}
          </>,
        )}
      {page === "wizard" &&
        candidate &&
        modal(
          "Nouvelle partie",
          <NewMatch
            game={candidate.game}
            group={candidate.players}
            profiles={s.profiles}
            selectGame={pickGame}
            manual={(players) =>
              setup(candidate.game, players, candidate.reverse)
            }
            start={(players) =>
              launch({
                game: candidate.game,
                players,
                reverse: candidate.reverse,
              })
            }
          />,
        )}
      {page === "propose" &&
        modal(
          "Proposer un jeu",
          <ProposalForm
            game={game}
            done={() => {
              P("proposals");
              refreshCatalog();
            }}
          />,
        )}
      {page === "proposals" &&
        modal(
          "Mes propositions",
          <CommunityPanel moderating={false} refresh={refreshCatalog} />,
        )}
      {page === "admin" &&
        modal(
          "Modération",
          <CommunityPanel moderating refresh={refreshCatalog} />,
        )}
      {page === "live-stats" && modal("Statistiques", <MatchStats m={m} />)}
      {page === "saved-stats" &&
        modal(
          "Statistiques",
          <>
            <MatchStats m={saved} />
            <button onClick={() => P("detail")}>Retour au résultat</button>
          </>,
        )}
      {page === "menu" &&
        modal(
          g.name,
          <>
            <button onClick={home}>
              <House />
              Accueil
            </button>
            {!Play && (
              <button onClick={() => P("rounds")}>Détail des manches</button>
            )}
            <button onClick={() => change({ ...m, reverse: !m.reverse })}>
              Inverser le sens
            </button>
            {g.id !== "flip" && !Play && (
              <button
                disabled={!canValidate}
                onClick={() =>
                  confirm("Terminer après cette manche ?") && finish(true)
                }
              >
                Terminer après cette manche
              </button>
            )}
            <button onClick={() => setup(g, ps, m.reverse)}>Recommencer</button>
            <button
              className="danger"
              onClick={() => setup(flip, undefined, false, false)}
            >
              Abandonner la partie
            </button>
          </>,
        )}
      {page === "goal" &&
        modal(
          "Objectif de points",
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const target =
                Number(new FormData(e.currentTarget).get("target")) || null;
              change({ ...m, game: { ...g, target } });
            }}
          >
            <input
              data-focus
              name="target"
              aria-label="Objectif"
              type="number"
              min="1"
              max="999999999"
              required={g.id === "flip"}
              inputMode="numeric"
              defaultValue={g.target ?? ""}
            />
            <button className="primary">Valider</button>
          </form>,
        )}
      {page === "game" &&
        modal(
          game.id ? "Modifier le jeu" : "Créer un jeu",
          <GameForm game={game} submit={saveGame} />,
        )}
      {page === "profiles" &&
        modal(
          "Mes joueurs",
          <>
            {s.profiles.map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  F(x);
                  P("profile");
                }}
              >
                <Avatar p={x} />
                {x.name}
                <Pencil />
              </button>
            ))}
            <button
              onClick={() => {
                F({ ...guest(s.profiles.length), name: "" });
                P("profile");
              }}
            >
              <Plus />
              Ajouter un joueur
            </button>
          </>,
        )}
      {(page === "seat" || page === "profile") &&
        modal(
          page === "seat" ? "Place " + (i + 1) : "Profil",
          <PlayerForm
            p={profile}
            seat={page === "seat"}
            profiles={s.profiles}
            used={ps.map((x) => x.id)}
            remove={
              page === "seat"
                ? canRemove
                  ? () => remove(i)
                  : undefined
                : s.profiles.some((x) => x.id === profile.id)
                  ? () => {
                      if (confirm("Supprimer ce profil ?")) {
                        commit({
                          profiles: s.profiles.filter(
                            (x) => x.id !== profile.id,
                          ),
                        });
                        P("profiles");
                      }
                    }
                  : undefined
            }
            submit={(v, saveProfile, d) => {
              const profiles = saveProfile
                ? [...s.profiles.filter((x) => x.id !== v.id), v]
                : s.profiles;
              if (page === "profile") {
                commit({
                  profiles,
                  current: playing
                    ? m
                    : { ...m, players: ps.map((x) => (x.id === v.id ? v : x)) },
                });
                P("profiles");
                return;
              }
              const players = ps.slice(),
                k = (i + d + n) % n;
              players[i] = players[k];
              players[k] = v;
              commit({ profiles, current: { ...m, players } });
              close();
            }}
          />,
        )}
      {page === "score" &&
        modal(
          p.name,
          <form
            onSubmit={(e) => {
              e.preventDefault();
              point(entry);
            }}
          >
            <div className="row summary">
              <Avatar p={p} />
              <strong>{totals[i]} pts au total</strong>
            </div>
            <label>
              Points de la manche {r + 1}
              <input
                data-focus
                className="score"
                inputMode="numeric"
                placeholder="Points"
                required
                value={entry}
                onChange={(e) => input(e.target.value)}
              />
            </label>
            <div className="wrap">
              {g.negative && (
                <button
                  type="button"
                  onClick={() =>
                    input(entry.startsWith("-") ? entry.slice(1) : "-" + entry)
                  }
                >
                  ±
                </button>
              )}
              {[g.bonus, -g.penalty].filter(Boolean).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => input(String((Number(entry) || 0) + v))}
                >
                  {v > 0 ? "Bonus +" : "Pénalité "}
                  {v}
                </button>
              ))}
              {g.quick.map((v, k) => (
                <button key={k} type="button" onClick={() => input(String(v))}>
                  {v}
                </button>
              ))}
            </div>
            <div className="row">
              <button type="button" onClick={close}>
                Annuler
              </button>
              <button type="button" onClick={() => point("0", g.id === "flip")}>
                {g.id === "flip" ? "Bust · 0" : "0 point"}
              </button>
              <button className="primary grow">
                {previous || m.draft[i] !== null ? "Corriger" : "Valider"}
                <Check />
              </button>
            </div>
          </form>,
        )}
      {page === "rounds" &&
        modal(
          "Manches",
          <>
            <strong>Manche {m.rounds.length + 1} en cours</strong>
            {ps.map((x, k) => (
              <button key={x.id} onClick={() => select(k)}>
                {x.name}
                <span className="grow" />
                {m.draft[k] ?? "—"}
                <Pencil />
              </button>
            ))}
            <Rounds
              m={m}
              edit={select}
              editRound={
                expected === undefined
                  ? undefined
                  : (round) => {
                      R(round);
                      P("edit-round-total");
                    }
              }
            />
            {!!m.rounds.length && (
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(
                      "Rouvrir la dernière manche validée et retirer les saisies de la manche en cours ?",
                    )
                  )
                    change(reopen(m), true);
                }}
              >
                Annuler la dernière manche
              </button>
            )}
          </>,
        )}
      {page === "edit-round-total" &&
        expected !== undefined &&
        modal(
          "Corriger la manche " + (r + 1),
          <EditRoundTotal
            match={m}
            index={r}
            expected={expected}
            cancel={() => P("rounds")}
            save={(row) => {
              change(
                {
                  ...m,
                  rounds: m.rounds.map((oldRow, i) => (i === r ? row : oldRow)),
                },
                true,
              );
              P("rounds");
            }}
          />,
        )}
      {(page === "winner" || page === "detail") &&
        modal(
          page === "winner" ? "Partie terminée" : "Résultat",
          <>
            <Ranking m={saved} />
            <button onClick={() => P("saved-stats")}>
              Voir les statistiques
            </button>
            <button className="primary" onClick={() => launch(saved)}>
              Rejouer
              <RotateCw />
            </button>
            {HistoryView ? <HistoryView m={saved} /> : <Rounds m={saved} />}
          </>,
        )}
      {page === "history" &&
        modal(
          "Historique",
          <>
            {!s.history.length ? (
              "Aucune partie terminée."
            ) : (
              <>
                <select
                  aria-label="Filtrer par jeu"
                  value={filter}
                  onChange={(e) => L(e.target.value)}
                >
                  <option value="">Tous les jeux</option>
                  {[
                    ...new Map(
                      s.history.map((x) => [x.game.id, x.game.name]),
                    ).entries(),
                  ].map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
                <details>
                  <summary>Statistiques · {history.length} partie(s)</summary>
                  {stats(history).map((x, k) => (
                    <div className="row" key={k}>
                      <strong className="grow">{x.name}</strong>
                      {x.wins} / {x.played} victoires ·{" "}
                      {Math.round((x.wins / x.played) * 100)} %
                    </div>
                  ))}
                </details>
                {history.map((x) => (
                  <button
                    key={x.id}
                    onClick={() => {
                      I(s.history.indexOf(x));
                      P("detail");
                    }}
                  >
                    {x.game.name} · {date(x)}
                    <ArrowRight />
                  </button>
                ))}
              </>
            )}
          </>,
        )}
      {page === "settings" &&
        modal(
          "Paramètres",
          <>
            <label>
              Apparence
              <select
                value={s.theme}
                onChange={(e) => commit({ theme: e.target.value })}
              >
                <option value="auto">Automatique</option>
                <option value="clair">Clair</option>
                <option value="sombre">Sombre</option>
              </select>
            </label>
            <button
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(s)], { type: "application/json" }),
                );
                a.download = "tour-de-table.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              <Download />
              Exporter les données
            </button>
            <label className="upload">
              <Upload />
              Importer un fichier JSON
              <input
                type="file"
                accept=".json"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    const next = parse(await file.text());
                    if (
                      confirm(
                        "Remplacer toutes les données locales par cette sauvegarde ?",
                      )
                    ) {
                      save(next);
                      set(next);
                      U([]);
                      close();
                    }
                  } catch {
                    alert(
                      "Import impossible. Vérifiez le fichier et l’espace disponible.",
                    );
                  }
                }}
              />
            </label>
            <small>
              Joueurs, parties et statistiques restent sur cet appareil.
            </small>
            {communityEnabled && (
              <details>
                <summary>Catalogue communautaire</summary>
                <button onClick={() => P("proposals")}>Mes propositions</button>
                <button onClick={() => P("admin")}>
                  Administration du catalogue
                </button>
              </details>
            )}
            <details>
              <summary>Installer l’application</summary>Sur iPhone, ouvrez le
              site dans Safari, puis Partager et Sur l’écran d’accueil. Sur
              Android, ouvrez le menu de Chrome puis Ajouter à l’écran d’accueil
              ou Installer.
            </details>
          </>,
        )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
try {
  load();
  root.render(<App />);
} catch {
  root.render(<p>Sauvegarde illisible. Données locales conservées.</p>);
}
