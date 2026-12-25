# Tour de Table

Compteur familial en français pour Flip Seven, Skull King et vos propres jeux. React, TypeScript, Vite et PWA. Les données de jeu restent sur l’appareil. Le partage de règles passe par un catalogue communautaire Supabase facultatif, sans compte obligatoire pour jouer.

**Nouvelle partie** ouvre le choix du jeu, le nombre de places et la liste des prénoms. Sélectionnez un profil proposé pour reprendre son avatar ou saisissez un prénom. **Configurer sur la table** permet de déplacer les places avant de lancer. **Rejouer avec les mêmes joueurs** reprend le dernier groupe.

**Statistiques** présente les joueurs de la partie, leurs courbes et leurs indicateurs. Les résultats sont calculés sur les manches validées. Pour Flip Seven, le bouton **Bust** mémorise explicitement le Bust. Les manches anciennes dont la source du zéro est inconnue affichent un tiret pour les indicateurs concernés.

Consultez le [guide Supabase](SUPABASE.md) pour activer le partage de jeux, les sessions anonymes, le CAPTCHA et la modération.

## Classement et Skull King

En partie, **Liste** présente les rangs, y compris les ex æquo (1, 1, 3). Les places de la table départagent uniquement l’ordre d’affichage. Les jeux au score le plus faible inversent le tri.

Choisir **Skull King** dans le catalogue et disposer les joueurs. Les dix manches suivent la progression demandée de une à dix cartes, même à huit joueurs. Vérifier que le paquet est suffisant pour cette progression. Le compteur ne simule ni les cartes ni les plis.

1. Renseigner toutes les annonces, zéro compris. **Valider les paris** ouvre les résultats. **Paris** permet de les rectifier en conservant les résultats saisis.
2. Saisir les plis gagnés et les bonus acquis. Un pari positif exact rapporte 20 points par pli. Une erreur coûte 10 points par pli d’écart. À zéro, le gain ou la perte vaut 10 fois le nombre de cartes. Le bonus ne s’applique qu’au pari exact. Vérifier soi-même que les deux alliés ont réussi avant de saisir le Butin. Les plis annulés sont acceptés. Voir les [règles et la FAQ de l’éditeur](https://www.grandpabecksgames.com/pages/skull-king).
3. **Feuille** conserve les colonnes fixes par joueur. Toucher une case validée pour voir les bonus et corriger une manche de la partie en cours. **Classement** trie les totaux en direct. Après la dixième manche, les meilleures égalités sont partagées. L’historique terminé reste consultable en lecture seule.

Les sauvegardes v1 gardent leur clé et leurs champs. Les nouveaux groupes et les marques de Bust sont des champs facultatifs. Les préférences et anciennes parties ne nécessitent aucune conversion. Pour actualiser une installation existante, la rouvrir en ligne et accepter la mise à jour.

Pour ajouter un jeu spécialisé, enregistrer son moteur dans `src/engines.ts` et ses composants de partie et d’historique dans `src/interfaces.ts`. Le moteur initialise et valide ses détails puis définit la transition et la condition de fin. Les points communs restent dans `draft` et `rounds`. Les jeux personnalisés conservent le moteur générique.

## Essayer sur PC

Ouvrir **Tour-de-Table.html** dans Chrome ou Edge pour utiliser la version autonome. Elle fonctionne sans serveur et sans installation. La persistance des fichiers locaux dépend du navigateur et du chemin du fichier. Exporter ses données avant de le déplacer. Le site HTTPS et le fichier local ont des sauvegardes distinctes.

## Jouer

- L’accueil donne accès aux jeux et au catalogue. Choisir un jeu ouvre sa configuration guidée. Le logo ramène à l’accueil pendant une partie. Le bouton **Reprendre la partie** restaure la table avec les scores saisis.
- Toucher une place pour modifier le prénom ou choisir un profil. Cocher la case pour le conserver dans **Joueurs**. Les invités restent dans les parties auxquelles ils ont participé. Utiliser **Avancer** et **Reculer** pour échanger deux voisins ou glisser une place sur une autre à la souris. Les boutons + et − modifient le nombre de places.
- Le sens de la table change l’ordre physique. Il reste possible de saisir les points dans n’importe quel ordre. Le centre permet de régler l’objectif avant de commencer. Utiliser **Liste** quand les prénoms sont longs ou les participants nombreux.
- Choisir **Nouvelle partie**, toucher une place, entrer les points et valider. Un tiret indique un score manquant. **Bust** enregistre zéro immédiatement. Une coche indique un score renseigné. La couronne distingue la tête du classement. Toucher à nouveau la même place pour remplacer les points.
- **Manches** donne accès aux scores précédents de la partie en cours. On peut les corriger ou rouvrir la dernière manche. La flèche en haut à droite annule la dernière action de score après confirmation, dans la session courante. L’historique des parties terminées est conservé en lecture seule.
- **Valider la manche** apparaît une fois tous les scores renseignés. À partir de 200 points par défaut pour Flip Seven, le plus haut total gagne. Une égalité en tête prolonge la partie pour tous. La [FAQ de l’éditeur](https://theop.games/pages/flip-7-faqs) précise le départage au-delà de 200. Le seuil inclusif est celui retenu pour cette application. Aucune carte ni combinaison du jeu n’est simulée.
- Le résultat propose une revanche immédiate. **Historique** affiche les classements, les durées, le détail des manches et les statistiques filtrables par jeu. Les victoires sont individuelles. Une égalité finale ne compte comme victoire pour personne. La durée inclut le temps passé avec l’application fermée.
- Dans **Paramètres**, choisir le thème, exporter le JSON ou importer une sauvegarde après confirmation. L’import remplace les données du navigateur. Les profils, parties et saisies locales ne sont pas synchronisés. Une suppression des données du site ou une navigation privée peut entraîner leur perte. Éviter les modifications simultanées dans plusieurs onglets.

## Ajouter un jeu

**Créer un jeu** ouvre un formulaire. Donner un nom, une couleur et une icône. Un seuil de points atteint par au moins une personne ou une limite de manches déclenche la fin, selon la première condition satisfaite. Sans limite, utiliser **Terminer** sur une manche complète. La victoire dépend séparément du score le plus haut ou le plus bas.

Exemple pour un jeu de pénalités sur cinq manches, sélectionner cinq manches, laisser le seuil vide, puis choisir le score le plus faible. Dans **Règles avancées**, définir les limites de joueurs, les négatifs, l’égalité finale, les bonus, les pénalités et les raccourcis comme `5, 10, 20`. Un raccourci remplit le champ. Bonus et pénalité ajustent sa valeur. Sans égalité finale, les manches continuent jusqu’à un résultat unique.

Ouvrir le catalogue pour modifier, dupliquer ou supprimer une définition. Les parties conservent leurs règles. Les règles sont des données, sans scripts. Pour un mécanisme supplémentaire, étendre `Game`, `basic`, `invalid` et `triggered` dans `src/rules.ts`, puis le formulaire, la validation d’import et les tests. Prévoir une migration pour les anciennes sauvegardes si le format change.

## Développement

Node.js 24 et npm. Depuis le répertoire du projet sous PowerShell, exécuter les commandes utiles.

```powershell
npm.cmd ci
npm.cmd run dev
```

Pour valider la version de production, arrêter le serveur de développement puis lancer ces commandes. Les tests utilisent Chrome installé sous Windows. Sur Linux, exécuter au préalable `npx playwright install --with-deps chromium`.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run e2e
node scripts/portable.mjs
npm.cmd run preview
```

Vitest couvre le calcul et le format des données. Playwright sert le build sous `/table/` sur le port 4192, teste le mode hors connexion, la reprise, l’import, la correction, le classement et la disposition. Les captures sont dans `test-results/`. La commande portable régénère le fichier HTML autonome.

Les modules métier sont `rules.ts`, `matches.ts`, `scores.ts`, `players.ts`, `stats.ts` et `storage.ts`. Le stockage local est versionné en v1. Le rendu se trouve dans `board.tsx`, `art.tsx`, `forms.tsx` et `main.tsx`.

## Mettre à jour GitHub Pages

Dans le dépôt existant, un envoi sur la branche main déclenche le workflow de tests et de publication. Vérifier le résultat dans [Actions](https://github.com/FFW-gus/tour-de-table/actions) et rouvrir le [site](https://ffw-gus.github.io/tour-de-table/) en ligne.

## Publier une copie sur un nouveau dépôt GitHub Pages

Ces opérations publient le code du projet dans un nouveau dépôt public. Ne jamais déposer un export personnel JSON dans ce dépôt. Extraire l’archive des sources dans un dossier vide et ouvrir PowerShell à la racine contenant package.json et .github.

```powershell
gh auth login --web --git-protocol https
gh auth setup-git
git init -b main
git add .
git commit -m "Tour de Table"
gh repo create tour-de-table --public --source=. --remote=origin
```

Dans le nouveau dépôt GitHub, ouvrir **Settings → Pages → Build and deployment → Source** et choisir **GitHub Actions**. Si GitHub demande une première branche, pousser d’abord main puis relancer le workflow après activation.

```powershell
git push -u origin main
```

Dans **Actions → Tour de Table**, attendre le succès des tests et du déploiement. Le lien du job deploy mène au site, généralement `https://IDENTIFIANT.github.io/tour-de-table/`. Pour relancer, utiliser **Run workflow** sur main. Le workflow vérifie la page publique, le manifeste et le service worker. Seul dist est publié sur Pages. Chaque nouvel envoi sur main relance les tests puis la publication. Le PC peut être éteint.

## Installer sur téléphone

1. Charger le lien HTTPS en ligne une première fois et attendre la fin du chargement.
2. Sur iPhone, ouvrir Safari, puis **Partager → Sur l’écran d’accueil → Ajouter**. Sur Android, menu de Chrome puis **Ajouter à l’écran d’accueil** ou **Installer l’application**.
3. Ouvrir l’icône une première fois en ligne. Relancer ensuite en mode avion pour vérifier le cache sur ce téléphone. Tester la reprise avec une saisie. Les mises à jour proposent un rechargement et conservent le stockage local du site.
