# Avancement

Dernière mise à jour : 23 décembre 2026.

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

## Étape suivante : créer un cours par photo, dans l'app

But : tout se passe dans StudyAI. On appuie sur Ajouter, on prend la photo, le cours apparaît.

1. **Fonction Supabase** `supabase/functions/create-course/` : reçoit le texte ou les photos, appelle l'IA, renvoie le JSON du cours.
2. **IA de départ** : `glm-4.6v-flash` de Zhipu (open.bigmodel.cn), gratuite et accessible en Chine. API au format OpenAI, donc l'adresse, le modèle et la clé sont des réglages : on peut passer à `glm-4.6v` ou à un modèle Qwen sans changer le code.
3. **Clé secrète** `AI_API_KEY` : dans les secrets de Supabase, saisie par le propriétaire. Jamais dans le site, le dépôt ou une conversation.
4. **Protection** : la fonction exige un utilisateur connecté, limite le nombre de cours par jour, le nombre de photos (4) et leur taille.
5. **Photos** : réduites sur le téléphone avant l'envoi. Bouton appareil photo et bouton galerie. Elles ne sont pas conservées.
6. **Qualité** : réponse validée par `parseCourse` et par l'alignement du pinyin (`tokenizer.js`), avec une seule nouvelle tentative qui indique l'erreur. L'élève relit et corrige le cours avant de l'ajouter.
7. **À faire en premier** : comparer `glm-4.6v-flash`, `glm-4.6v` et un modèle Qwen sur 3 vraies photos (texte, pinyin, traduction), puis choisir.

Le copier-coller reste en secours. Dans Claude, la page continue d'utiliser Claude.

## Ensuite

1. Tester sur téléphone, puis fusionner `parcours-lecons` dans `main` pour mettre le site en ligne.
2. Vérifier que Supabase répond bien depuis la Chine, avec et sans VPN.

## Décisions

| Sujet                             | Choix                                                 | Raison                                                            |
| --------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| Création des cours hors de Claude | API d'une IA chinoise, derrière une fonction Supabase | Tout se passe dans l'app, gratuit ou presque, accessible en Chine |
| Technique                         | Modules ES, sans framework                            | Rien à compiler, facile à lire                                    |
| Cœurs (vies)                      | Pas de cœurs                                          | Se tromper fait partie de l'apprentissage                         |
