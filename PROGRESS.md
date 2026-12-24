# Avancement

Dernière mise à jour : 24 décembre 2026.

## Pour reprendre avec Claude Code

1. Partir de `main`, et travailler sur une branche pour tout changement de code.
2. Lire « Où on en est ». Supabase et le connecteur ne sont utiles que hors de Claude.
3. Le propriétaire débute avec ces outils : avancer une étape à la fois, avec des mots simples, et lui dire exactement où cliquer.
4. Montrer la migration avant de l'appliquer. Vérifier que l'ordinateur est relié au bon compte Supabase : l'ancien contient d'autres projets, à ne pas toucher.

## Où on en est

Le réseau de Guangzhou est lent : la page dans Claude met trop de temps à s'ouvrir. L'app principale devient donc le site GitHub Pages, installé sur le téléphone et utilisable sans réseau. La page dans Claude reste à jour, avec la création de cours par photo.

En ligne depuis le 23 décembre 2026 : https://amd2002.github.io/studyai/ (branche `main`).

### Ajouter un cours à l'app installée

Le propriétaire envoie la photo de sa leçon à Claude, dans une conversation qui a accès au dépôt. Claude :

1. lit la photo et écrit le cours en suivant `COURSE_PROMPT` (`js/core/course.js`) ;
2. l'ajoute à la fin de `courses.json`, avec un `id` unique et la matière du livre (`subject`), sans modifier les cours existants ;
3. lance `npm test`, qui vérifie chaque cours, puis envoie sur `main`.

L'app le reçoit à l'ouverture, ou avec le bouton « Chercher les nouveaux cours ». Le dépôt est peut-être public : n'y mettre que le contenu de la leçon.

### Fait

- Parcours vide au départ. On ajoute un cours en photo (appareil ou galerie) ou en texte, et Claude crée les leçons avec l'abonnement.
- Séance du jour sur le livre Boya, la priorité du propriétaire : lire, écrire et comprendre à fond (`js/core/daily.js`). Quatre étapes : se rappeler, apprendre, comprendre, écrire. Une leçon est découpée en portions de 3 phrases et 4 mots au plus, avec 3 caractères à écrire, une par jour, et la suivante attend que tous les caractères aient été écrits. Pas d'exercice de prononciation : écarté.
- Par cours : 8 leçons et 2 coffres. On apprend avant d'être interrogé : « Découvrir » montre le texte avec le mot à mot, puis chaque leçon de mots montre 3 mots avant de les demander. Les leçons s'ouvrent dans l'ordre.
- Une erreur : la fiche revient, puis la question. Ensuite, répétition espacée.
- Sauvegarde sur le compte Claude, reçue en direct par les autres appareils, réessayée après une coupure.
- Écriture par morceaux, à l'essai sur la leçon 1 (18 caractères) : histoire, puzzle, fin à écrire, puis de mémoire. À enlever si elle ne plaît pas : retirer `hanzi` de `courses.json` suffit.
- Après une erreur : mots mal placés montrés, et ordre des mots expliqué.
- L'app installée se met à jour toute seule.
- Lecture d'un cours : pinyin et traduction masquables, phrase révélée au toucher, « Tout écouter », vitesse lente.
- Un parcours par matière, un livre par matière (`js/core/subjects.js`). Les mots à revoir restent communs.
- Son : voix du téléphone, sinon voix de Claude (bouton à activer sur téléphone). Sans son, le pinyin s'affiche.
- Des tests de la logique, et un test complet dans un navigateur.

### Pas encore vérifié sur un vrai téléphone

- Le bouton du son et la voix chinoise.
- Le tracé au doigt.
- Le bouton « Prendre une photo ».

## Compte et leçons privées

### Supabase : fait le 24 décembre 2026

- Projet `czslrctvatojlsxmydfq`, dans le nouveau compte du propriétaire. Les autres projets Supabase ne concernent pas cette app.
- Une table, `documents` (`supabase/migrations/`) : la ligne `progress` et une ligne par cours. Chaque compte ne lit que ses lignes. L'ancienne base est rangée dans `supabase/archive/`.
- `js/services/account.js` : connexion par e-mail, sans bibliothèque. Pas d'inscription dans l'app : le compte se crée dans le tableau de bord Supabase, inscriptions fermées.
- `js/services/supabase-remote.js` : lit les versions, puis seulement ce qui a changé. La progression de deux appareils est réunie avant d'écrire.
- Pour ajouter une leçon privée : insérer une ligne `documents` avec l'`user_id` du propriétaire, `name` = `id` du cours, `data` = le cours validé par `parseCourse` et les tests. Elle arrive à l'ouverture de l'app.
  Contrôler d'abord le cours, gardé hors du dépôt : `node scripts/check-course.js cours.json`.
- Compte créé et connecté le 24 décembre 2026 : la progression arrive bien dans `documents`.
- Leçon 1 de Boya complète, en privé : `boya-01` (dialogue, journal, 6 phrases de grammaire, 25 mots, 3 points de grammaire avec leurs exemples, 30 exercices) et `boya-01-lecture` (texte de la page 7, 9 questions). Le cours d'essai `cours-2026-12-24-avion-en-retard` est retiré de son compte (`deleted`), mais reste dans `courses.json` : la tâche de rappel le lit.
- Exercices du livre : dans l'étape « Comprendre » de la séance du jour, et dans la leçon « Exercices du livre » du parcours. Les activités à deux de la page 7 n'y sont pas, sauf leurs deux exemples.
- Le propriétaire ne veut pas qu'on commente ses réponses écrites dans le livre : les photos servent seulement à construire la leçon.
- À vérifier : la vitesse de Supabase depuis Guangzhou, avec et sans VPN.

### Le connecteur Claude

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

Demande du propriétaire (24 décembre) : une leçon se reconstruit en plusieurs envois (textes, vocabulaire, grammaire), complète comme dans le livre. Claude dit ce qui manque et n'envoie la leçon dans l'app que lorsqu'elle est complète. La leçon 1 actuelle est un test, à remplacer.

Le dépôt et le site sont publics : ne pas y mettre le livre en entier. Les leçons complètes vont dans le Supabase privé du propriétaire.

Visuels montrés au propriétaire, à faire après ses essais : notes de classe (photo du tableau transformée en fiche, par matière) et sommaire du livre (`books/`). Toujours lui montrer un visuel avant de coder un nouvel écran.

## Décisions

| Sujet                             | Choix                                             | Raison                                         |
| --------------------------------- | ------------------------------------------------- | ---------------------------------------------- |
| Création des cours hors de Claude | Connecteur Claude (MCP), copier-coller en secours | Marche avec l'abonnement Pro, sans API payante |
| Technique                         | Modules ES, sans framework                        | Rien à compiler, facile à lire                 |
| Cœurs (vies)                      | Pas de cœurs                                      | Se tromper fait partie de l'apprentissage      |
| IA gratuites (GLM Flash, etc.)    | Écartées                                          | Qualité jugée insuffisante par le propriétaire |
| API Claude payante                | Écartée pour l'instant                            | Coût ; Pro n'inclut pas de crédits API         |
