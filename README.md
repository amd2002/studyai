# StudyAI chinois

Apprendre le chinois avec ses propres cours, en leçons courtes : choix, paires, phrases à remettre en ordre, textes à trous, exercices du livre, écoute et tracé des caractères.

## Lancer

```bash
npm install
npm start      # http://localhost:8080
npm test       # tests de la logique
npm run lint
python3 tests/browser_test.py   # joue toute l'app dans un navigateur (demande Playwright)
```

`npm run build` réunit toute l'app dans un seul `dist/index.html`, plus rapide sur un réseau lent.

## Organisation

| Dossier        | Rôle                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| `js/core/`     | La logique : exercices, répétition espacée, découpage des phrases. Ni écran, ni réseau, donc facile à tester. |
| `js/services/` | Le monde extérieur : sauvegarde, son, tracés, Claude.                                                         |
| `js/ui/`       | L'affichage. Un fichier par écran, et un par type d'exercice dans `ui/exercises/`.                            |
| `strokes/`     | Tracés de 3 755 caractères (Make Me a Hanzi, licence Arphic).                                                 |

`core` n'importe jamais `services` ni `ui`.

## Ajouter un type d'exercice

1. Fabriquer l'exercice dans `js/core/exercises.js`.
2. Créer `js/ui/exercises/<nom>.js` avec `action`, `render` et `mount`.
3. L'inscrire dans `VIEWS`, dans `js/ui/lesson.js`.

## Ajouter un cours

- **Dans Claude** : texte ou photos, Claude crée le cours directement.
- **App installée** : une leçon entière va dans la table privée de Supabase, et l'app la reçoit à l'ouverture. Marche à suivre dans `PROGRESS.md`. Un cours court et public va dans `courses.json`. On peut aussi coller une réponse de Claude.

## Sauvegarde

La progression est gardée sur l'appareil. Dans Claude, elle l'est aussi sur le compte. Dans l'app installée, elle l'est dans Supabase, une fois connecté depuis l'onglet Profil.

Le parcours est vide au départ. Des cours d'exemple existent dans `tests/fixtures/courses.js`.

L'ancienne version (React) reste dans l'historique Git ; son ancienne base est dans `supabase/archive/`.
