import { Anchor, ArrowRight, ChevronRight, Plus, Spade } from "lucide-react";
import { Avatar } from "./art";
import type { Match } from "./matches";
import type { Group } from "./NewMatch";
import type { Game } from "./rules";
import { scores } from "./scores";
import "./home.css";

type Props = {
  games: Game[];
  current?: Match;
  recent?: Group;
  openCatalog: () => void;
  choose: (game: Game) => void;
  resume: () => void;
  replay: (group: Group) => void;
  createGame: () => void;
};

function Avatars({ players }: { players: Match["players"] }) {
  return (
    <span className="home-avatars" aria-hidden="true">
      {players.slice(0, 4).map((player) => (
        <Avatar key={player.id} p={player} />
      ))}
      {players.length > 4 && (
        <span className="home-avatar-extra">+{players.length - 4}</span>
      )}
    </span>
  );
}

function PlayerNames({ players }: { players: Match["players"] }) {
  return (
    <span className="home-player-names">
      {players
        .slice(0, 4)
        .map((player) => player.name)
        .join(", ")}
      {players.length > 4 && ` et ${players.length - 4} de plus`}
    </span>
  );
}

function Progress({ match }: { match: Match }) {
  const { game, rounds, draft, players, skull } = match;
  const round = rounds.length + 1;
  const count = players.length;
  const skullRound = skull?.rows[round - 1];
  const recorded = skullRound
    ? skullRound.filter(
        (entry) => (skull?.results ? entry.tricks : entry.bid) !== null,
      ).length
    : draft.filter((score) => score !== null).length;
  const target = game.target;
  const best = target ? Math.max(...scores(match).totals) : 0;
  const unit = skullRound && !skull?.results ? "Paris saisis" : "Scores saisis";
  return (
    <div className="home-progress">
      <div>
        <strong>
          Manche {round}
          {game.limit ? ` / ${game.limit}` : ""}
        </strong>
        <span>
          {target
            ? `${best} / ${target} pts`
            : `${unit} · ${recorded}/${count}`}
        </span>
      </div>
      <progress
        max={target ?? count}
        value={target ? Math.max(0, Math.min(target, best)) : recorded}
        aria-label={target ? "Progression vers l’objectif" : unit}
      />
    </div>
  );
}

function GameArt({ game }: { game: Game }) {
  const builtIn = game.id === "flip" || game.id === "skull-king";
  return (
    <span
      className="home-game-art"
      style={{ "--game-tone": game.color } as React.CSSProperties}
      aria-hidden="true"
    >
      {builtIn ? (
        <span className="home-game-card-face">
          {game.id === "flip" ? "7" : <Anchor />}
        </span>
      ) : (
        <span className="home-game-card-face">{game.icon}</span>
      )}
    </span>
  );
}

export function Home({
  games,
  current,
  recent,
  openCatalog,
  choose,
  resume,
  replay,
  createGame,
}: Props) {
  return (
    <main className="home-main" id="accueil">
      <div className={`home-hero${current ? " home-hero-active" : ""}`}>
        <div className="home-hero-picture" aria-hidden="true" />
        <div className="home-hero-content">
          {current ? (
            <>
              <span className="home-live">
                <span aria-hidden="true" /> Partie en cours
              </span>
              <h1>{current.game.name}</h1>
              <div className="home-party">
                <Avatars players={current.players} />
                <PlayerNames players={current.players} />
              </div>
              <Progress match={current} />
            </>
          ) : (
            <>
              <Spade className="home-hero-suit" aria-hidden="true" />
              <h1>Place au jeu.</h1>
              <p>
                Les scores de vos jeux de société et de cartes, à portée de
                main.
              </p>
            </>
          )}
          <div className="home-hero-actions">
            <button
              className="home-start"
              onClick={current ? resume : openCatalog}
            >
              {current ? "Reprendre la partie" : "Nouvelle partie"}
              <ArrowRight aria-hidden="true" />
            </button>
            {current && (
              <button className="home-hero-secondary" onClick={openCatalog}>
                Nouvelle partie
              </button>
            )}
          </div>
        </div>
      </div>

      {!current && recent && (
        <button className="home-replay" onClick={() => replay(recent)}>
          <Avatars players={recent.players} />
          <span>
            <strong>Rejouer avec les mêmes joueurs</strong>
            <small>
              {recent.game.name} · <PlayerNames players={recent.players} />
            </small>
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
      )}

      <div className="home-library">
        <div className="home-library-heading">
          <h2>À quoi on joue ?</h2>
          <button className="home-catalog-link" onClick={openCatalog}>
            Tous les jeux <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <div className="home-games">
          {games.slice(0, 3).map((game) => (
            <button
              className="home-game"
              key={game.id}
              onClick={() => choose(game)}
            >
              <GameArt game={game} />
              <span className="home-game-label">
                <strong>{game.name}</strong>
                <small>
                  {game.id === "flip"
                    ? "Objectif 200 points"
                    : game.id === "skull-king"
                      ? "Paris et plis · 10 manches"
                      : game.id.startsWith("community:")
                        ? "Communautaire"
                        : "Personnalisé"}
                </small>
              </span>
              <ChevronRight aria-hidden="true" className="home-game-arrow" />
            </button>
          ))}
        </div>
        <button className="home-create" onClick={createGame}>
          <Plus aria-hidden="true" /> Créer un jeu
        </button>
      </div>
    </main>
  );
}
