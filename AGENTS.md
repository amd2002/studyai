# AGENTS.md

Pour tout agent de code (Codex, OpenCode, Cursor, etc.). Les règles sont les mêmes que pour Claude et ne sont écrites qu'à un seul endroit.

1. Lire `CLAUDE.md` en entier : commandes, architecture, règles, secrets, Git. Il s'applique à tous les agents.
2. Lire `PROGRESS.md` : où on en est et la suite. Pour ajouter une leçon : `LECONS.md`.
3. Avant chaque commit : `npm run lint && npm test`. Avant une mise en ligne : aussi `npm run build && python3 tests/browser_test.py`.
4. À la fin de chaque étape, mettre à jour `PROGRESS.md`.

Ne pas recopier de règles ici : modifier `CLAUDE.md`.

À ne jamais oublier :

- Le dépôt et le site sont publics. Aucun secret, et aucune leçon entière d'un livre.
- Un push sur `main` met le site en ligne.
