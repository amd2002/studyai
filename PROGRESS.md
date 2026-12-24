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

## Plus tard, seulement si l'app doit sortir de Claude

### Supabase

Décision : repartir d'une base vide, dans un nouveau projet Supabase. Les anciennes données ne sont pas reprises.

1. **Ranger les anciennes migrations.** Déplacer `supabase/migrations/0001_init.sql`, `0002_hanzi.sql` et `supabase/functions/analyze/` dans `supabase/archive/`. Sinon, `db push` recréerait les anciennes tables.
2. **Nouvelle migration**, avec deux tables et la RLS sur chacune :
   - `progress` : `user_id` (clé primaire), `data jsonb`, `updated_at` ;
   - `courses` : `user_id` et `id text` (clé primaire à deux), `data jsonb`, `deleted boolean`, `updated_at`.
3. **Séparer la sauvegarde distante** de `js/services/store.js` : une interface commune (`load`, `save`), avec une version Claude et une version Supabase. Garder `mergeProgress` pour réunir deux appareils, et la règle « un cours supprimé ne revient pas ».
4. **Connexion par email** : un écran simple. L'app reste utilisable sans compte.
5. **Client Supabase** copié dans `vendor/`, pas chargé depuis un CDN.
6. **Tests** : fusion de deux appareils, coupure réseau, cours supprimé.

Déployer la base depuis l'ordinateur, sans relier GitHub à Supabase :

```bash
npx supabase login                          # avec le compte du nouveau projet
npx supabase link --project-ref <REF>
npx supabase db push --dry-run              # vérifier ce qui sera appliqué
npx supabase db push
```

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

Le dépôt et le site sont publics : ne pas y mettre le livre en entier. Les leçons complètes vont dans le Supabase privé du propriétaire, dès qu'il en donne l'adresse et la clé `publishable`.

Visuels montrés au propriétaire, à faire après ses essais : notes de classe (photo du tableau transformée en fiche, par matière) et sommaire du livre (`books/`). Toujours lui montrer un visuel avant de coder un nouvel écran.

1. Tester sur téléphone, puis fusionner `parcours-lecons` dans `main` pour mettre le site en ligne.
2. Vérifier que Supabase répond bien depuis la Chine, avec et sans VPN.

## Décisions

| Sujet                             | Choix                                             | Raison                                         |
| --------------------------------- | ------------------------------------------------- | ---------------------------------------------- |
| Création des cours hors de Claude | Connecteur Claude (MCP), copier-coller en secours | Marche avec l'abonnement Pro, sans API payante |
| Technique                         | Modules ES, sans framework                        | Rien à compiler, facile à lire                 |
| Cœurs (vies)                      | Pas de cœurs                                      | Se tromper fait partie de l'apprentissage      |
| IA gratuites (GLM Flash, etc.)    | Écartées                                          | Qualité jugée insuffisante par le propriétaire |
| API Claude payante                | Écartée pour l'instant                            | Coût ; Pro n'inclut pas de crédits API         |
