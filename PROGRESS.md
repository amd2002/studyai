# Avancement

Dernière mise à jour : 23 décembre 2026.

## Pour reprendre avec Claude Code

1. Travailler sur la branche `parcours-lecons`.
2. Commencer par l'étape Supabase, puis le connecteur Claude.
3. Le propriétaire débute avec ces outils : avancer une étape à la fois, avec des mots simples, et lui dire exactement où cliquer.
4. Montrer la migration avant de l'appliquer. Vérifier que l'ordinateur est relié au bon compte Supabase : l'ancien contient d'autres projets, à ne pas toucher.

## Où on en est

La nouvelle version est sur la branche `parcours-lecons`. `main` contient encore l'ancienne app React.

### Fait

- Parcours par cours : 7 leçons (Mots 1, Mots 2, Écriture, Phrases, Grammaire, Écoute, Bilan) et 2 coffres.
- Exercices : choix, paires, phrase à remettre en ordre, texte à trous, écoute, tracé au doigt.
- Les erreurs reviennent dans la leçon, puis les mots reviennent selon la répétition espacée.
- XP, série de jours, objectif du jour, onglets Mots et Profil, mascotte animée, mode sombre.
- 4 cours fournis et tracés de 3 755 caractères.
- Ajout d'un cours : directement dans Claude, ou en copiant la demande dans Claude puis en collant la réponse.
- Manifeste et service worker pour installer l'app et l'utiliser hors connexion.
- 21 tests de la logique, plus un test complet dans un navigateur.

### Pas encore vérifié sur un vrai téléphone

- Le son en chinois.
- Le tracé au doigt.
- La création d'un cours à partir d'une photo.
- L'installation et le mode hors connexion.

### Limite connue

Hors de Claude, la progression reste sur un seul appareil.

## Prochaine étape : Supabase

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

## Étape suivante : le connecteur Claude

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
