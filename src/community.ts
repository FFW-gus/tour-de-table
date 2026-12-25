import { createClient } from "@supabase/supabase-js";
import { invalid, type Game } from "./rules";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishable = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as
  string | undefined;
export const captchaSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as
  string | undefined;
export const communityEnabled = Boolean(
  url?.match(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/) &&
  publishable?.startsWith("sb_publishable_"),
);
const options = (storageKey: string) => ({
  auth: { storageKey, detectSessionInUrl: false },
  global: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      fetch(input, {
        ...init,
        signal: init?.signal
          ? AbortSignal.any([init.signal, AbortSignal.timeout(9000)])
          : AbortSignal.timeout(9000),
      }),
  },
});
const visitor = communityEnabled
  ? createClient(url!, publishable!, options("tour-community-contributor"))
  : null;
export const admin = communityEnabled
  ? createClient(url!, publishable!, options("tour-community-admin"))
  : null;
const cacheKey = "tour-de-table-catalog-v1";

export type Rules = Omit<Game, "id">;
export function publicRules(g: Game): Rules {
  const {
    name,
    icon,
    color,
    min,
    max,
    limit,
    target,
    low,
    negative,
    ties,
    quick,
    bonus,
    penalty,
  } = g;
  return {
    name: name.trim(),
    icon,
    color,
    min,
    max,
    limit,
    target,
    low,
    negative,
    ties,
    quick: [...quick],
    bonus,
    penalty,
  };
}
export function validatePublic(g: Game) {
  if (
    invalid(g) ||
    g.name.length < 2 ||
    g.name.length > 40 ||
    /[<>\u0000-\u001f]/.test(g.name) ||
    g.quick.length > 12 ||
    [...g.quick, g.bonus, g.penalty, g.limit ?? 0, g.target ?? 0].some(
      (v) => Math.abs(v) > 999999999,
    )
  )
    throw Error("Règles incompatibles avec le catalogue.");
}
export const asGame = (entry: { game_id: string; rules: Rules }): Game => ({
  ...entry.rules,
  id: "community:" + entry.game_id,
});
export function cachedGames(): Game[] {
  try {
    const list: Game[] = JSON.parse(localStorage.getItem(cacheKey) || "[]");
    return list.filter((g) => g.id.startsWith("community:") && !invalid(g));
  } catch {
    return [];
  }
}
export async function fetchGames() {
  if (!visitor) return cachedGames();
  const games: Game[] = [];
  let after: string | undefined;
  for (;;) {
    const { data, error } = await visitor.rpc("community_list", {
      p_after: after ?? null,
    });
    if (error) throw error;
    const batch = data as { game_id: string; rules: Rules }[];
    games.push(...batch.map(asGame));
    if (batch.length < 200) break;
    after = batch.at(-1)!.game_id;
  }
  games.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  try {
    localStorage.setItem(cacheKey, JSON.stringify(games));
  } catch {
    /* Cache facultatif */
  }
  return games;
}
export async function contributorReady() {
  const { data } = await visitor!.auth.getSession();
  return !!data.session;
}
export async function ensureContributor(token: string) {
  if (await contributorReady()) return;
  const { error } = await visitor!.auth.signInAnonymously({
    options: { captchaToken: token },
  });
  if (error) throw error;
}
export type Proposal = {
  id: string;
  game_id: string;
  rules: Rules;
  status: "pending" | "approved" | "rejected" | "archived";
  created_at: string;
  updated_at: string;
};
export async function proposals(moderating: boolean, offset: number) {
  const client = moderating ? admin! : visitor!;
  if (!moderating && !(await contributorReady())) return [];
  const { data, error } = await client
    .from("community_games")
    .select("id,game_id,rules,status,created_at,updated_at")
    .order("updated_at", { ascending: false })
    .order("id")
    .range(offset, offset + 19);
  if (error) throw error;
  return data as Proposal[];
}
export async function duplicate(game: Game, series?: string) {
  const { data, error } = await visitor!.rpc("community_duplicate", {
    p_rules: publicRules(game),
    p_game: series ?? null,
  });
  if (error) throw error;
  return !!data;
}
export async function submitGame(game: Game, series?: string) {
  const { error } = await visitor!.rpc("community_submit", {
    p_rules: publicRules(game),
    p_game: series ?? null,
  });
  if (error) throw error;
}
export async function withdraw(id: string) {
  const { error } = await visitor!.rpc("community_withdraw", { p_id: id });
  if (error) throw error;
}
export async function isAdmin() {
  const { data } = await admin!.rpc("community_is_admin");
  return data === true;
}
export async function moderate(
  p: Proposal,
  status: Proposal["status"],
  rules?: Game,
) {
  const { error } = await admin!.rpc("community_moderate", {
    p_id: p.id,
    p_status: status,
    p_rules: rules ? publicRules(rules) : null,
  });
  if (error) throw error;
}
export function communityError(e: unknown) {
  if (
    e &&
    typeof e === "object" &&
    "message" in e &&
    typeof e.message === "string"
  ) {
    const known = [
      "Limite",
      "Règles",
      "Nom réservé",
      "Une proposition",
      "Cette configuration",
      "Accès réservé",
      "Proposition",
      "Jeu inaccessible",
    ];
    if (known.some((s) => (e.message as string).startsWith(s)))
      return e.message;
    if ("code" in e && e.code === "23505")
      return "Un jeu utilise déjà ce nom ou une proposition est en cours.";
  }
  return "Le service communautaire est indisponible ou la demande a échoué.";
}
