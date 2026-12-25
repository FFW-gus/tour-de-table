# Activer le catalogue communautaire

Les parties, profils, scores et statistiques restent sur l’appareil. L’intégration distante envoie les règles des jeux explicitement proposés. Le site GitHub Pages fonctionne aussi lorsque les variables ci-dessous sont absentes.

## Configuration Supabase

1. Créer un projet [Supabase](https://supabase.com/dashboard). Dans **SQL Editor**, exécuter une seule fois le fichier [202612220001_community.sql](supabase/migrations/202612220001_community.sql). Pour un projet lié avec Supabase CLI, le même fichier est utilisable avec `supabase db push`.
2. Dans **Authentication → Sign In / Providers**, activer **Allow anonymous sign-ins**. Activer le fournisseur **Email**. Dans **Authentication → URL Configuration**, définir la Site URL sur `https://ffw-gus.github.io/tour-de-table/`.
3. Dans Cloudflare Turnstile, créer un widget pour l’hôte `ffw-gus.github.io`. Renseigner la clé **secrète du widget** dans **Supabase → Authentication → Attack Protection → CAPTCHA protection** en choisissant Turnstile. Conserver les limites de débit Supabase Auth. La clé secrète du widget reste dans Supabase. [Configuration CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha)
4. Dans **Authentication → Users**, créer le compte administrateur avec une adresse vérifiée et un mot de passe unique. Copier son UUID, puis exécuter dans le SQL Editor en remplaçant la valeur.

```sql
insert into private.catalog_admins (user_id)
values ('UUID_DU_COMPTE_ADMIN');
```

Le rôle est réservé aux comptes permanents présents dans cette table. La retirer révoque immédiatement la modération. Les identifiants de connexion ne vont ni dans GitHub ni dans les variables du site.

## Variables du site

Dans **GitHub → Settings → Secrets and variables → Actions → Variables** du dépôt `FFW-gus/tour-de-table`, ajouter les trois variables publiques. Pour un essai local, copier `.env.example` dans `.env.local` et les renseigner.

| Variable | Valeur |
| --- | --- |
| `VITE_SUPABASE_URL` | URL HTTPS du projet, de la forme `https://reference.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clé **Publishable** du projet, qui commence par `sb_publishable_` |
| `VITE_TURNSTILE_SITE_KEY` | Clé **publique** du widget Turnstile |

Relancer **Actions → Tour de Table → Run workflow** sur `main`. Les visiteurs peuvent lire les jeux approuvés sans compte. Une session anonyme est créée lors de la première proposition après la vérification CAPTCHA. L’appareil et le contexte navigateur qui conservent cette session peuvent proposer une révision ou retirer une proposition en attente. L’administration se trouve dans **Paramètres → Catalogue communautaire → Administration du catalogue**.

## Vérification après activation

1. Dans un profil navigateur neuf, créer un jeu privé, vérifier qu’il est jouable, puis utiliser le bouton de proposition du catalogue. Résoudre le CAPTCHA. Vérifier le statut **En attente**.
2. En navigation privée, vérifier que ce jeu n’apparaît pas. Se connecter comme administrateur, contrôler la configuration et approuver. Recharger le catalogue depuis un navigateur sans compte.
3. Proposer une version modifiée depuis la session d’origine. Refuser une version et approuver la suivante. Vérifier que la version publique est conservée pendant l’attente et après un refus, et que les parties ouvertes conservent les anciennes règles.
4. Mettre le téléphone en mode avion après un chargement en ligne. Relancer l’application et jouer avec un jeu en cache.

Le test automatisé PostgreSQL valide la migration, les permissions et le cycle de modération avec des identités simulées. Il ne valide pas les identifiants, le CAPTCHA ni les réglages d’un projet hébergé. Les fonctions de soumission limitent les propositions à cinq par jour et par identité. L’activation du CAPTCHA et les quotas d’authentification réduisent la création abusive d’identités anonymes. [Sessions anonymes Supabase](https://supabase.com/docs/guides/auth/auth-anonymous) · [Politiques RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
