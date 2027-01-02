# Avancement

Dernière mise à jour : 28 décembre 2026.

## Pour reprendre

1. Lire `CLAUDE.md`, puis ce fichier, puis `LECONS.md` s'il s'agit d'une leçon. Partir de `main` et travailler sur une branche.
2. Le propriétaire débute avec ces outils : une étape à la fois, des mots simples, et lui dire exactement où toucher.
3. Lui montrer un visuel avant de coder un nouvel écran.
4. Ses photos servent seulement à construire la leçon : ne pas commenter ses réponses écrites dans le livre.
5. Il travaille dans une conversation Claude ou dans Claude Code : faire `git pull` avant de commencer, car l'autre a pu avancer.
6. Supabase : seul le projet `czslrctvatojlsxmydfq` concerne cette app. Ne pas toucher aux autres.

## Où on en est

- En ligne depuis le 23 décembre 2026 : https://amd2002.github.io/studyai/ (branche `main`). C'est l'app principale, installée sur l'iPhone du propriétaire et utilisable sans réseau, car le réseau de Guangzhou est lent.
- La page dans Claude reste à jour, avec la création de cours par photo.
- Compte Supabase créé et connecté le 24 décembre 2026. La progression y arrive.
- Leçon 1 de Boya complète et reçue sur son iPhone le 24 décembre 2026. Il commence la partie 1 sur 11.

| Cours en privé    | Contenu                                                                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `boya-01`         | Pages 1 à 7 : dialogue, journal, 25 mots, 3 points de grammaire avec leurs exemples, 25 caractères par morceaux, 30 exercices             |
| `boya-01-lecture` | Pages 7 et 8 : texte « 第一次坐飞机 » (Dì yī cì zuò fēijī, Mon premier vol), 7 mots, 7 caractères par morceaux, 9 questions               |
| `boya-24`         | Pages 163 à 167 : texte « 人生 » (Rénshēng, La vie), 15 phrases, 28 mots, 4 points de grammaire, 28 caractères par morceaux, 15 exercices |
| `boya-24-lecture` | Page 168 : texte « 万幸 » (Wànxìng, Quelle chance !), 20 phrases, 11 mots, 9 caractères par morceaux                                      |
| `digest-boya`     | Résumé du prof, leçons 1 à 20 : 620 mots, 59 points de grammaire. Dans l'onglet Résumé                                                    |

Le cours d'essai `cours-2026-12-24-avion-en-retard` est retiré de son compte (`deleted`) mais reste dans `courses.json`, dont on ne retire rien. La tâche programmée « Rappel chinois » ne lit plus ce fichier : elle envoie une phrase courte et le lien de l'app.

## Ajouter une leçon

Suivre `LECONS.md`. Le propriétaire envoie toutes les pages, puis écrit « C'est tout pour cette leçon ».

- Le skill `ajoute-cours-chinois` suit l'ancienne méthode (leçon courte, dans `courses.json`) : ne pas l'utiliser pour une leçon entière.
- `courses.json` ne sert plus qu'aux cours courts et publics.

## Fait

- Séance du jour sur le livre Boya, la priorité du propriétaire : lire, écrire et comprendre à fond (`js/core/daily.js`). Quatre étapes : se rappeler, apprendre, comprendre, écrire. Une leçon est découpée en portions d'environ 3 phrases et 4 mots, avec 3 caractères à écrire. La suivante attend que tous les caractères aient été écrits. Pas d'exercice de prononciation : écarté.
- Parcours par cours : 8 leçons et 2 coffres, plus « Exercices du livre » si le cours en a. On apprend avant d'être interrogé, et les leçons s'ouvrent dans l'ordre.
- Exercices du livre : phrases à construire, dialogues à compléter, vrai ou faux, questions sur le texte. Dans l'étape « Comprendre » de la séance, et 10 à la fois dans le parcours. Les activités à deux restent en dehors.
- Exemples de grammaire du livre, repliés sous chaque règle.
- Mots à placer : 9 blocs au plus, regroupés comme dans la leçon (`blocksOf`), en bas de l'écran, avec « Un indice ». Une phrase plus longue n'est jamais à remettre en ordre.
- Après une erreur : mots mal placés montrés et ordre des mots expliqué. La fiche revient, puis la question. Ensuite, répétition espacée.
- Écriture par morceaux, à l'essai : histoire, puzzle, fin à écrire, puis de mémoire. À enlever si elle ne plaît pas : retirer `hanzi` des cours suffit.
- Lecture d'un cours : pinyin et traduction masquables, phrase révélée au toucher, « Tout écouter ».
- Un parcours et un livre par matière (`js/core/subjects.js`). Les mots à revoir restent communs.
- Son : voix du téléphone, sinon voix de Claude (bouton à activer sur téléphone). Sans son, le pinyin s'affiche.
- Voix chinoise du téléphone : la plus naturelle est choisie (`js/core/voices.js`), et on peut en changer dans l'onglet du profil. Les vieilles voix robotiques d'Apple passent en dernier.
- Sons originaux, fabriqués par le navigateur (`js/services/effects.js`) : clic sur une carte, carillon qui monte avec les bonnes réponses, série de 5, erreur douce, fin de leçon, coffre. En ligne depuis le 28 décembre 2026, avec les six points suivants.
- Leçons rangées par numéro, même ajoutées dans le désordre (`js/core/lesson-order.js`). La séance du jour finit la leçon commencée, puis prend la plus petite pas encore faite. En haut du parcours, une rangée de boutons mène à chaque leçon.
- Synthèse pour le cahier, à la fin de chaque leçon et de la séance du jour : 4 mots au plus à écrire sur papier, 5 fois si raté, 3 fois si fragile, 1 fois si su, avec l'ordre des traits à déplier (`js/core/homework.js`). Le propriétaire ne veut pas de papier pendant les exercices.
- « Tracer au doigt » : dans chaque leçon et chaque note, 4 caractères à la fois, 3 copies chacun au doigt (modèle montré, modèle repassé, case vide avec le modèle au-dessus). Les moins recopiés passent d'abord (`buildCopyLesson`, `progress.copied`). Ne compte pas comme écrit de mémoire.
- Notes de classe : la photo d'un tableau, envoyée dans Claude, devient une fiche courte rangée dans sa matière (`parseNote` dans `js/core/course.js`, `js/ui/notes.js`, guide dans `LECONS.md`). La première note, `note-2026-12-25-ecoute` (听力), est dans son compte depuis le 28 décembre 2026.
- Onglet « Résumé » (`js/core/digest.js`, `js/ui/digest.js`) : le résumé du prof, à part du parcours long, en jeu. Une partie, 9 écrans au plus sans erreur : 5 mots montrés, paires, une seule question par mot (sens lu, entendu, ou bons tons), une règle puis le mot qui manque. Toucher une réponse la valide. Raccourci le 28 décembre 2026 : le propriétaire trouvait qu'il y avait trop d'allers-retours. Les mots ratés reviennent, et « Partie suivante » enchaîne. Un mot su dans le parcours compte aussi ici. Leçons 15 et 20 sans grammaire dans le fichier du prof. Visuel validé par le propriétaire.
- Rappels envoyés par StudyAI (`js/services/reminders.js`, `sw.js`, `supabase/functions/reminders/`) : toucher la notification ouvre l'app, et non Claude. Tables, horaire et fonction installés dans Supabase le 28 décembre 2026. Reste l'essai sur son iPhone.
- L'app installée se met à jour toute seule.
- Affichage contrôlé de 320 à 1280 px et téléphone couché, avec les marges de l'iPhone simulées. À confirmer sur son iPhone.
- « Chercher les nouveaux cours » regarde le site et le compte. Les tracés des leçons privées sont gardés pour écrire sans réseau.
- Des tests de la logique, et un test complet dans un navigateur.

### À vérifier avec le propriétaire

- Les nouveaux sons, et la voix choisie sur son iPhone. Si aucune voix ne lui plaît : proposer des voix enregistrées, rangées avec les leçons privées.
- La durée d'une séance : la raccourcir si elle dépasse 20 minutes.
- La méthode d'écriture par morceaux, et le tracé au doigt.
- La vitesse de la sauvegarde depuis Guangzhou, avec et sans VPN.
- Le bouton « Prendre une photo » dans la page Claude.
- Que les inscriptions sont bien fermées dans Supabase.
- Que la tâche « Rappel chinois » arrive bien sur son téléphone.

## Mettre les rappels en service

Fait le 28 décembre 2026, avec son accord : migration, fonction `reminders` (`verify_jwt` à faux, elle vérifie elle-même son jeton) et mise en ligne. Reste :

1. Il ouvre l'app, Profil, « Activer les rappels ». Envoyer un essai : `select public.send_reminders();`, puis lire `net._http_response`.
2. La tâche « Rappel chinois » de Claude est en pause depuis le 28 décembre 2026 : ses notifications ouvraient Claude. La supprimer quand l'essai a réussi.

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
4. Lui proposer, après la leçon 1, d'écrire la phrase au clavier au lieu de placer les mots.
5. En attente de son accord, visuels déjà montrés : mots du quotidien, sommaire du livre.
6. En attente : traducteur pour les autres apps. Il a dit d'attendre.
7. « Écouter la leçon », comme un podcast, demandé le 30 décembre 2026 : visuel et extrait de la leçon 24 envoyés, attendre son accord. Un fichier audio préparé d'avance, car la voix du téléphone se coupe écran verrouillé ; stockage privé dans Supabase. Voix gratuite Kokoro (`ff_siwis`, `zf_xiaoxiao`). Comparer chaque pinyin lu à celui de la leçon : elle se trompait sur 迷倒 (mí dǎo).

## Décisions

| Sujet                          | Choix                                                              | Raison                                         |
| ------------------------------ | ------------------------------------------------------------------ | ---------------------------------------------- |
| Création des leçons            | Dans la conversation Claude du projet ; connecteur (MCP) plus tard | Marche avec l'abonnement, sans API payante     |
| Technique                      | Modules ES, sans framework                                         | Rien à compiler, facile à lire                 |
| Cœurs (vies)                   | Pas de cœurs                                                       | Se tromper fait partie de l'apprentissage      |
| IA gratuites (GLM Flash, etc.) | Écartées                                                           | Qualité jugée insuffisante par le propriétaire |
| API Claude payante             | Écartée pour l'instant                                             | Coût ; Pro n'inclut pas de crédits API         |
| Leçons entières d'un livre     | Supabase privé                                                     | Le dépôt et le site sont publics               |
