# StudyAI chinois

Apprendre le chinois avec ses propres cours, en leçons courtes : choix, paires, phrases à remettre en ordre, textes à trous, écoute et tracé des caractères.

## Lancer

```bash
npm install
npm start      # http://localhost:8080
npm test       # tests de la logique
npm run lint
python3 tests/browser_test.py   # joue toute l'app dans un navigateur (demande Playwright)
```

Il n'y a pas de compilation : `npm run build` copie seulement le site dans `dist/`.

## Organisation

| Dossier        | Rôle                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| `js/core/`     | La logique : exercices, répétition espacée, découpage des phrases. Ni écran, ni réseau, donc facile à tester. |
| `js/services/` | Le monde extérieur : sauvegarde, son, tracés, Claude.                                                         |
| `js/ui/`       | L'affichage. Un fichier par écran, et un par type d'exercice dans `ui/exercises/`.                            |
| `js/data/`     | Les cours fournis.                                                                                            |
| `strokes/`     | Tracés de 3 755 caractères (Make Me a Hanzi, licence Arphic).                                                 |

`core` n'importe jamais `services` ni `ui`.

## Ajouter un type d'exercice

1. Fabriquer l'exercice dans `js/core/exercises.js`.
2. Créer `js/ui/exercises/<nom>.js` avec `action`, `render` et `mount`.
3. L'inscrire dans `VIEWS`, dans `js/ui/lesson.js`.

## Ajouter un cours

- **Dans Claude** : texte ou photos, Claude crée le cours directement.
- **Hors de Claude** : l'app donne une demande à copier dans Claude, puis on colle la réponse.

## Sauvegarde

La progression est gardée sur l'appareil. Dans Claude, elle l'est aussi sur le compte. Hors de Claude, il n'y a pas encore de synchronisation : elle est à brancher dans `js/services/store.js`.

L'ancienne version (React et Supabase) reste dans l'historique Git ; `supabase/` est conservé.
