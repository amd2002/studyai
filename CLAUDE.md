# CLAUDE.md

App pour apprendre le chinois avec ses propres cours, en leçons courtes. Usage principal : téléphone, au doigt, en Chine. L'état du travail et la suite sont dans `PROGRESS.md` : le lire en premier et le mettre à jour à la fin de chaque étape. Pour ajouter ou corriger une leçon : `LECONS.md`. `AGENTS.md` renvoie ici : ne pas y recopier de règles.

## Commandes

```bash
npm install
npm start                       # http://localhost:8080
npm run lint && npm test        # à passer avant chaque commit
npm run format
node scripts/check-course.js private/cours.json   # contrôle une leçon privée
npm run build                   # réunit l'app dans un seul fichier, dans dist/
python3 tests/browser_test.py   # joue l'app dans Chromium (demande Playwright)
```

## Architecture

JavaScript en modules ES, sans framework. On travaille sur les modules ; `npm run build` les réunit dans un seul `index.html`, car le réseau en Chine est lent. C'est `dist/` qui est mis en ligne et publié dans Claude.

- `js/core/` : logique pure (exercices, répétition espacée, découpage des phrases). N'importe jamais `services` ni `ui`.
- `js/services/` : monde extérieur (sauvegarde, son, tracés, Claude).
- `js/ui/` : affichage. Un fichier par écran, un par type d'exercice dans `ui/exercises/`.
- `js/main.js` : relie le tout.
- `strokes/` : tracés des caractères, rangés par `code Unicode % 64`. Ne pas modifier à la main.

L'app tourne à deux endroits : dans une page Claude (`globalThis.claude` existe) et sur GitHub Pages (il n'existe pas). `js/services/claude.js` renvoie `null` quand une fonction manque. Toute nouveauté doit marcher dans les deux cas.

Où est quoi :

| Pour changer…                         | Regarder                                                             |
| ------------------------------------- | -------------------------------------------------------------------- |
| la séance du jour                     | `js/core/daily.js`, `js/ui/daily.js`                                 |
| la fabrication des exercices          | `js/core/exercises.js`                                               |
| l'affichage d'un exercice             | `js/ui/exercises/`, inscrit dans `js/ui/lesson.js`                   |
| la répétition espacée, la progression | `js/core/progress.js`                                                |
| le format d'un cours                  | `js/core/course.js`, `js/core/book-exercises.js`                     |
| le parcours et l'ordre des leçons     | `js/core/path.js`                                                    |
| le résumé du prof (onglet Résumé)     | `js/core/digest.js`, `js/ui/digest.js`                               |
| les rappels                           | `js/services/reminders.js`, `sw.js`, `supabase/functions/reminders/` |
| la sauvegarde et le compte            | `js/services/store.js`, `supabase-remote.js`, `account.js`           |

## Règles

- Code clair avant tout : noms explicites, petites fonctions, pas de copier-coller. Toute logique ajoutée dans `core` a son test.
- Interface en français. Le chinois s'affiche toujours avec pinyin et traduction, et en plus grand qu'eux.
- HTML : toujours passer par `html` de `js/ui/html.js`, qui échappe les textes. Jamais de concaténation.
- Aucune ressource externe (Google Fonts, CDN) : elles sont souvent bloquées en Chine. Tout est dans le dépôt.
- Marges de l'iPhone (encoche, trait du bas) : utiliser `--safe-top`, `--safe-bottom`, `--safe-left`, `--safe-right` (`css/base.css`). Vérifier un nouvel écran de 320 à 430 px de large, et téléphone couché.
- L'app installée se met à jour toute seule (`js/services/updates.js`, `version.json` écrit par le build), jamais au milieu d'une leçon.
- L'app doit s'ouvrir et marcher sans réseau (`sw.js`). Limiter le nombre et le poids des requêtes.
- Jamais de question sur ce qui n'a pas encore été montré. L'ordre est imposé par `missingLesson` (`js/core/path.js`).
- `courses.json` contient les cours envoyés à l'app installée : on ajoute à la fin, on ne change jamais un `id`. Corriger le contenu d'un cours est possible, l'app le met à jour.
- `hanzi`, facultatif, apprend l'écriture par morceaux : histoire, puzzle, fin à écrire (`js/core/hanzi.js`). `strokes` donne les numéros des traits de chaque morceau, à partir de 0 : un test vérifie qu'ils couvrent le caractère. `isTrick` est faux seulement si l'histoire est la vraie origine. Rien pour les caractères sans morceaux utiles.
- `examples`, facultatif, sur un point de grammaire : les exemples du livre, repliés sous la règle.
- `note`, sur chaque phrase, explique l'ordre des mots : elle s'affiche après une erreur. `also` donne les autres ordres justes, s'il y en a.
- `exercises`, facultatif, contient les exercices du livre (`js/core/book-exercises.js`) : `build` (construire la phrase) ou `choose` (choisir ; la première option est la bonne, et l'app les mélange). `after` : la dernière phrase à avoir vue avant. `help` : les mots que la leçon n'a pas montrés.
- Contrôler un cours privé avec `node scripts/check-course.js cours.json`. Si un cours gagne un nouveau champ, changer le numéro de `VERSIONS_KEY` (`js/services/supabase-remote.js`), sinon les téléphones gardent l'ancienne copie.
- `glossary` explique tous les mots des phrases absents de `words` : un test le vérifie.
- Ne pas changer les numéros de `LESSON` (`js/core/path.js`), la valeur `SPACE` (`js/services/store.js`) ni les champs `l`, `d`, `t` : la progression enregistrée en dépend. Sinon, prévoir une migration.
- Chaque cours de `courses.json` a un `subject` : `boya` (读写), `speaking` (口语), `reading` (阅读) ou `listening` (听力) (`js/core/subjects.js`, un livre par matière). Ne jamais changer ces `id`.
- L'`id` d'une leçon de livre est `matière-numéro` (`boya-10`) : c'est lui qui la range (`js/core/lesson-order.js`).
- `books/` contient le sommaire des livres : reprendre le titre exact de la leçon quand un cours en vient. Ces fichiers ne sont pas envoyés dans l'app.
- Une leçon entière d'un livre ne va jamais dans `courses.json`, qui est public : elle s'écrit dans `private/` (ignoré par Git) et va dans la table privée `documents` de Supabase. Marche à suivre et format : `LECONS.md`.
- `kind: "digest"` : le résumé du prof, joué par parties de 5 mots, à part du parcours et de la séance du jour. Chaque partie montre d'abord ses mots et sa règle. Format : `LECONS.md`.
- Un cours importé n'est jamais fiable : il passe par `parseCourse` (`js/core/course.js`).
- Ne pas copier la marque Duolingo (logo, mascotte, visuels). La mascotte est la chèvre de `js/ui/mascot.js`.
- Sur téléphone, le bouton du son est dessiné par Claude dans `#sound-slot`, et le son est coupé à chaque ouverture (`js/services/audio.js`).
- Tout nouveau fichier de `js/` s'ajoute aux `modulepreload` de `index.html` (un test le vérifie).

## Secrets

- Dans le code du site : seulement l'URL Supabase et la clé `publishable` (ou `anon`).
- Jamais dans le dépôt : clé `secret` ou `service_role`, mot de passe de la base, jeton d'accès, clé d'API d'une IA.
- Chaque table Supabase a la Row Level Security activée, limitée à `auth.uid()`.

## Git

- Travailler sur une branche. Un push sur `main` met le site en ligne (`.github/workflows/deploy.yml`) : seulement avec l'accord du propriétaire, et après `python3 tests/browser_test.py`.
- `HANDBOOK.md` et `supabase/archive/` décrivent l'ancienne version (React). Ils servent d'archive, pas de référence.
