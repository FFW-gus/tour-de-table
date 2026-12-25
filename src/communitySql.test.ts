import { PGlite } from "@electric-sql/pglite";
import migration from "../supabase/migrations/202612220001_community.sql?raw";
import { it, expect } from "vitest";

const owner = "10000000-0000-0000-0000-000000000001";
const other = "10000000-0000-0000-0000-000000000002";
const moderator = "10000000-0000-0000-0000-000000000003";
const rules = {
  name: "Dés du village",
  icon: "🎲",
  color: "#682dab",
  min: 2,
  max: 6,
  limit: 8,
  target: null,
  low: false,
  negative: false,
  ties: true,
  quick: [5, 10],
  bonus: 0,
  penalty: 0,
};
it("applique RLS, valide les règles et publie uniquement les versions approuvées", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      create function auth.jwt() returns jsonb language sql stable as $$
        select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb
      $$;
      grant usage on schema auth to anon,authenticated;
    `);
    await db.exec(migration);
    for (const id of [owner, other, moderator])
      await db.query("insert into auth.users values($1)", [id]);
    await db.query("insert into private.catalog_admins values($1)", [
      moderator,
    ]);
    async function signAs(id = "", anonymous = true) {
      await db.exec(id ? "set role authenticated" : "set role anon");
      await db.query(
        "select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",
        [id, JSON.stringify({ is_anonymous: anonymous })],
      );
    }
    const published = () =>
      db.query<{ game_id: string; rules: typeof rules }>(
        "select * from community_list()",
      );
    async function submit(r: object, series: string | null = null) {
      return (
        await db.query<{ id: string }>("select community_submit($1,$2) as id", [
          r,
          series,
        ])
      ).rows[0].id;
    }
    const moderate = (id: string, status: string) =>
      db.query("select community_moderate($1,$2)", [id, status]);
    await signAs();
    expect((await published()).rows).toEqual([]);
    await expect(submit(rules)).rejects.toThrow();
    await signAs(owner);
    await expect(submit({ ...rules, players: ["secret"] })).rejects.toThrow(
      "Règles invalides",
    );
    const id = await submit(rules);
    const series = (
      await db.query<{ game_id: string }>("select game_id from community_games")
    ).rows[0].game_id;
    await expect(
      db.query("update community_games set status='approved'"),
    ).rejects.toThrow("permission denied");
    await expect(
      db.query("insert into private.catalog_admins values($1)", [owner]),
    ).rejects.toThrow("permission denied");
    await expect(moderate(id, "approved")).rejects.toThrow("Accès réservé");
    await signAs(other);
    expect((await db.query("select * from community_games")).rows).toEqual([]);
    await expect(submit(rules, series)).rejects.toThrow("Jeu inaccessible");
    await signAs(moderator, true);
    await expect(moderate(id, "approved")).rejects.toThrow("Accès réservé");
    await signAs(moderator, false);
    await moderate(id, "approved");
    await signAs();
    await expect(db.query("select * from community_games")).rejects.toThrow(
      "permission denied",
    );
    expect((await published()).rows[0].rules.limit).toBe(8);
    await signAs(owner);
    const declined = await submit({ ...rules, limit: 9 }, series);
    await signAs(moderator, false);
    await moderate(declined, "rejected");
    expect((await published()).rows[0].rules.limit).toBe(8);
    await signAs(owner);
    const revision = await submit({ ...rules, limit: 10 }, series);
    await signAs(moderator, false);
    await moderate(revision, "approved");
    expect((await published()).rows[0].rules.limit).toBe(10);
    await moderate(revision, "archived");
    expect((await published()).rows).toEqual([]);
    await signAs(owner);
    await submit({ ...rules, name: "Variante 4" });
    await submit({ ...rules, name: "Variante 5" });
    await expect(submit({ ...rules, name: "Variante 6" })).rejects.toThrow(
      "Limite",
    );
  } finally {
    await db.close();
  }
}, 25000);
