# Avancement

Dernière mise à jour : 24 décembre 2026.

## Pour reprendre

1. Lire `CLAUDE.md`, puis ce fichier. Partir de `main` et travailler sur une branche.
2. Le propriétaire débute avec ces outils : une étape à la fois, des mots simples, et lui dire exactement où toucher.
3. Lui montrer un visuel avant de coder un nouvel écran.
4. Ses photos servent seulement à construire la leçon : ne pas commenter ses réponses écrites dans le livre.
5. Supabase : seul le projet `czslrctvatojlsxmydfq` concerne cette app. Ne pas toucher aux autres.

## Où on en est

- En ligne depuis le 23 décembre 2026 : https://amd2002.github.io/studyai/ (branche `main`). C'est l'app principale, installée sur l'iPhone du propriétaire et utilisable sans réseau, car le réseau de Guangzhou est lent.
- La page dans Claude reste à jour, avec la création de cours par photo.
- Compte Supabase créé et connecté le 24 décembre 2026. La progression y arrive.
- Leçon 1 de Boya complète et reçue sur son iPhone le 24 décembre 2026. Il commence la partie 1 sur 11.

| Cours en privé    | Contenu                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `boya-01`         | Pages 1 à 7 : dialogue, journal, 25 mots, 3 points de grammaire avec leurs exemples, 25 caractères par morceaux, 30 exercices |
| `boya-01-lecture` | Pages 7 et 8 : texte « 第一次坐飞机 » (Dì yī cì zuò fēijī, Mon premier vol), 7 mots, 7 caractères par morceaux, 9 questions   |

Le cours d'essai `cours-2026-12-24-avion-en-retard` est retiré de son compte (`deleted`), mais reste dans `courses.json` : la tâche programmée « Rappel chinois » lit ce fichier.

## Ajouter une leçon

Le propriétaire envoie toutes les pages d'une leçon dans la conversation Claude du projet, puis écrit « C'est tout pour cette leçon ». Le skill `ajoute-cours-chinois` suit encore l'ancienne méthode (leçon courte, dans `courses.json`) : ne pas l'utiliser pour une leçon entière.

1. **Lire toutes les pages** et dire ce qui manque. Sommaire du livre : `books/`.
2. **Écrire le cours hors du dépôt**, qui est public. `id` : `boya-02`, `boya-02-lecture`, etc. Champs : `js/core/course.js`, `js/core/hanzi.js` et `js/core/book-exercises.js`. `COURSE_PROMPT` donne les règles du texte, du pinyin et des mots.
   - Toutes les phrases des textes, avec `note` ; tous les mots du livre ; `glossary` complet.
   - Les points de grammaire, avec `examples` : les exemples du livre.
   - `hanzi` pour les caractères qui ont des morceaux utiles.
   - `exercises` : ceux du livre, avec `after` et `help`.
3. **Contrôler** : `node scripts/check-course.js cours.json`, puis jouer le cours dans l'app avec `python3 tests/browser_test.py dossier-captures cours.json` (faire `npm run build` avant).
4. **Insérer** une ligne dans `documents` : `user_id` du propriétaire, `name` = `id` du cours, `data` = le cours. Vérifier que `md5(data::text)` est le `md5` affiché par le contrôle.
5. L'app reçoit la leçon à l'ouverture. Pour retirer un cours : `deleted = true`, sans effacer la ligne.

Un cours court et public peut encore aller à la fin de `courses.json`.

## Fait

- Séance du jour sur le livre Boya, la priorité du propriétaire : lire, écrire et comprendre à fond (`js/core/daily.js`). Quatre étapes : se rappeler, apprendre, comprendre, écrire. Une leçon est découpée en portions d'environ 3 phrases et 4 mots, avec 3 caractères à écrire. La suivante attend que tous les caractères aient été écrits. Pas d'exercice de prononciation : écarté.
- Parcours par cours : 8 leçons et 2 coffres, plus « Exercices du livre » si le cours en a. On apprend avant d'être interrogé, et les leçons s'ouvrent dans l'ordre.
- Exercices du livre : phrases à construire, dialogues à compléter, vrai ou faux, questions sur le texte. Dans l'étape « Comprendre » de la séance, et 10 à la fois dans le parcours. Les activités à deux restent en dehors.
- Exemples de grammaire du livre, repliés sous chaque règle.
- Après une erreur : mots mal placés montrés et ordre des mots expliqué. La fiche revient, puis la question. Ensuite, répétition espacée.
- Écriture par morceaux, à l'essai : histoire, puzzle, fin à écrire, puis de mémoire. À enlever si elle ne plaît pas : retirer `hanzi` des cours suffit.
- Lecture d'un cours : pinyin et traduction masquables, phrase révélée au toucher, « Tout écouter ».
- Un parcours et un livre par matière (`js/core/subjects.js`). Les mots à revoir restent communs.
- Son : voix du téléphone, sinon voix de Claude (bouton à activer sur téléphone). Sans son, le pinyin s'affiche.
- L'app installée se met à jour toute seule.
- Affichage contrôlé de 320 à 1280 px et téléphone couché, avec les marges de l'iPhone simulées. À confirmer sur son iPhone.
- « Chercher les nouveaux cours » regarde le site et le compte. Les tracés des leçons privées sont gardés pour écrire sans réseau.
- Des tests de la logique, et un test complet dans un navigateur.

### À vérifier avec le propriétaire

- La durée d'une séance : la raccourcir si elle dépasse 20 minutes.
- La méthode d'écriture par morceaux, et le tracé au doigt.
- La vitesse de la sauvegarde depuis Guangzhou, avec et sans VPN.
- Le bouton « Prendre une photo » dans la page Claude.
- Que les inscriptions sont bien fermées dans Supabase.
- Que la tâche « Rappel chinois » arrive bien sur son téléphone.

## Compte Supabase

- Projet `czslrctvatojlsxmydfq`. Une table, `documents` (`supabase/migrations/`) : la ligne `progress` et une ligne par cours. Chaque compte ne lit que ses lignes. L'ancienne base est rangée dans `supabase/archive/`.
- `js/services/account.js` : connexion par e-mail, sans bibliothèque. Pas d'inscription dans l'app : le compte se crée dans le tableau de bord.
- `js/services/supabase-remote.js` : lit les versions, puis seulement ce qui a changé. La progression de deux appareils est réunie avant d'écrire.
- Montrer une migration au propriétaire avant de l'appliquer.

## Le connecteur Claude : idée pour plus tard

Pas commencé. Pour l'instant, les leçons s'ajoutent dans la conversation Claude du projet.

But : prendre une leçon en photo dans l'app Claude, écrire « ajoute ce cours », et la retrouver dans StudyAI. Sans copier-coller, sans API payante, avec un abonnement Claude Pro.

1. **Serveur MCP distant** dans une fonction Supabase (`supabase/functions/mcp/`), relié à Claude comme connecteur personnalisé.
2. **Deux outils** :
   - `ajouter_cours` : reçoit le cours en JSON (`title`, `sentences`, `words`, `grammar`). Sa description reprend les règles de `COURSE_PROMPT` ;
   - `lister_cours` : titres des cours déjà présents, pour éviter les doublons.
3. **Pas de photo à transférer.** Claude lit la photo dans la conversation et envoie seulement le JSON.
4. **Validation** avec `parseCourse`. En cas d'erreur, répondre ce qui manque, pour que Claude corrige tout seul.
5. **Sécurité** : la fonction est publique sur Internet, donc elle exige une authentification et n'écrit que dans le compte du propriétaire. Vérifier dans la documentation de Claude ce que Pro permet (en-tête fixe ou OAuth). Aucun secret dans le dépôt.
6. **Dans l'app** : les nouveaux cours arrivent à l'ouverture et au retour au premier plan. L'onglet Ajouter explique la marche à suivre. Le copier-coller reste en secours.
7. **À tester tôt, avant de tout construire** : un connecteur minimal, appelé depuis l'app Claude du téléphone avec une vraie photo.

Interdit : utiliser l'identifiant ou le jeton de l'abonnement Claude dans l'app. Voir https://code.claude.com/docs/en/legal-and-compliance.

## Ensuite

1. Recueillir l'avis du propriétaire sur la leçon 1, et régler la longueur des séances.
2. Construire la leçon 2 de Boya quand il envoie les pages.
3. Ajouter le sommaire des trois autres livres dans `books/`, quand il l'envoie.
4. En attente de son accord, visuels déjà montrés : mots du quotidien, notes de classe (photo du tableau transformée en fiche), sommaire du livre.
5. En attente : traducteur pour les autres apps. Il a dit d'attendre.

## Décisions

| Sujet                          | Choix                                                              | Raison                                         |
| ------------------------------ | ------------------------------------------------------------------ | ---------------------------------------------- |
| Création des leçons            | Dans la conversation Claude du projet ; connecteur (MCP) plus tard | Marche avec l'abonnement, sans API payante     |
| Technique                      | Modules ES, sans framework                                         | Rien à compiler, facile à lire                 |
| Cœurs (vies)                   | Pas de cœurs                                                       | Se tromper fait partie de l'apprentissage      |
| IA gratuites (GLM Flash, etc.) | Écartées                                                           | Qualité jugée insuffisante par le propriétaire |
| API Claude payante             | Écartée pour l'instant                                             | Coût ; Pro n'inclut pas de crédits API         |
| Leçons entières d'un livre     | Supabase privé                                                     | Le dépôt et le site sont publics               |
