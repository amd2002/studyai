# Construire une leçon

Guide pour transformer les pages d'un livre en leçon de l'app. Modèle complet et vérifié par les tests : `tests/fixtures/complete-course.json`. Partir de ce fichier.

## Règles à respecter

- **Tout le livre, rien d'inventé** : tous les textes, tous les mots, toute la grammaire et ses exemples, tous les exercices faisables seul. Dire au propriétaire ce qui manque ou n'est pas lisible avant de construire.
- **Privé** : écrire le cours dans `private/`, que Git ignore. Jamais dans `courses.json`, ni ailleurs dans le dépôt, qui est public.
- **Apprendre avant d'être interrogé** : un mot que la leçon n'a pas montré doit être dans `help`.
- Les photos servent seulement à construire la leçon : ne pas commenter les réponses écrites par le propriétaire.
- Français simple et naturel, apostrophe `’`, espace insécable avant `:`, `;`, `?` et `!`. Tout mot chinois cité est suivi de son pinyin et de son sens.

## Découper

- Un texte principal = un cours : `boya-02`. Le texte de lecture à la fin de la leçon = un second cours : `boya-02-lecture`.
- `title` : le titre exact du livre (`books/boya.json`).
- L'app découpe ensuite toute seule en séances d'environ 3 phrases (`js/core/daily.js`).

- L'`id` donne la place de la leçon : matière, puis numéro sur deux chiffres (`boya-10`, `speaking-03`, `reading-05`, `listening-12`). Les leçons peuvent arriver dans le désordre : l'app les range par numéro (`js/core/lesson-order.js`). Vérifier le numéro sur la page du livre ; s'il n'est pas visible, le demander.

## Les champs

| Champ       | Contenu                                                                                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sentences` | Les phrases des textes, dans l'ordre, sans le nom de celui qui parle. Nombres en caractères. `note` explique l'ordre des mots. `also` : les autres ordres justes, sans ponctuation.                                |
| `words`     | Toute la liste de vocabulaire (生词). Chaque mot doit être dans une phrase ; sinon, ajouter à la fin une phrase du livre qui l'utilise. Deux mots n'ont jamais le même sens français.                              |
| `glossary`  | Tous les autres mots des phrases, même les plus simples.                                                                                                                                                           |
| `grammar`   | Les règles. `keyword` est présent dans la phrase numéro `sentence` (à partir de 0). `examples` : les exemples du livre.                                                                                            |
| `hanzi`     | Les caractères des `words` qui ont des morceaux utiles. `strokes` : numéros des traits, à partir de 0 ; ensemble, les morceaux couvrent tout le caractère. `isTrick` : `false` si l'histoire est la vraie origine. |
| `exercises` | Les exercices du livre. Voir plus bas.                                                                                                                                                                             |

Le pinyin des phrases a une syllabe par caractère, un espace entre les mots, et les changements de ton (`yí dào`, `bú shì`). `一下儿` s'écrit `yíxiàr`, et une apostrophe sépare deux syllabes ambiguës (`shí'èr`).

### Exercices

- `build` : construire la phrase `solution`. Neuf blocs au maximum, sinon l'écran est trop chargé.
- `choose` : `lines` montre le dialogue ou la question, avec `＿＿` pour le trou. **La première option est la bonne**, l'app les mélange. Sert aussi au vrai ou faux (`对`, `错`, avec leur traduction).
- Les mauvaises réponses doivent être vraiment fausses. En cas de doute, en choisir une autre.
- `after` : numéro de la dernière phrase à avoir vue avant l'exercice. Répartir les exercices au fil du texte, après la règle qu'ils utilisent.
- `task` : consigne courte, deux lignes au plus sur un téléphone.
- Laisser de côté les activités à deux et les rédactions libres.

## Note de classe

Le propriétaire envoie la photo d'un tableau : lui expliquer l'essentiel dans la conversation, puis en faire une note. Modèle vérifié : `tests/fixtures/class-note.json`.

- Mêmes champs qu'un cours, avec `kind: "note"`, `date` (`AAAA-MM-JJ`, le jour de la classe) et `summary` (de quoi parle le tableau, en deux ou trois phrases). `id` : `note-AAAA-MM-JJ-sujet`.
- Garder l'essentiel : 5 à 10 mots, 3 à 8 phrases, 2 points de grammaire au plus.
- Trous d'un exercice : ne jamais présenter une réponse devinée comme sûre. La laisser hors de la note, ou attendre la correction. Si une phrase est raccourcie, le dire dans `summary`.
- Même contrôle et même envoi qu'une leçon. La note va dans sa matière, hors du parcours ; ses mots reviennent en révision une fois travaillés.

### Reconnaître la matière

1. Ce que dit le propriétaire : « note de classe, écoute ».
2. Le titre ou le numéro de la leçon, comparé à `books/`.
3. Le type d'activité : 听 (écouter) → `listening`, 会话 ou 口语 (parler) → `speaking`, 阅读 (lire) → `reading`, 生词, 语法 et 写 (mots, grammaire, écrire) → `boya`.
4. Toujours pas sûr : lui demander. Ne pas ranger au hasard.

## Résumé du prof

Le prof donne un fichier Excel : les mots et la grammaire de plusieurs leçons, sans les textes. Un seul document par livre, `digest-boya`, joué dans l'onglet **Résumé**. Modèle vérifié : `tests/fixtures/digest.json`.

- `kind: "digest"`, `subject`, puis `lessons` : `number`, `title` (le titre exact du livre), `words` et `grammar`.
- `words` : deux mots d'une même leçon n'ont jamais un sens français en commun. Pas de chinois dans `fr`.
- `grammar` : `pattern`, `py`, `fr` et `examples`. Dans `fr`, chaque mot chinois est suivi de son pinyin entre parenthèses.
- Chaque exemple a `gap`, le mot à retrouver, et `wrong`, deux mots vraiment faux dans cette phrase.
- Pour ajouter une leçon au résumé : relire le document dans Supabase, l'ajouter à `lessons`, contrôler, renvoyer.

## Vérifier

```bash
node scripts/check-course.js private/boya-02.json    # format, pinyin, mot à mot, traits ; affiche un md5
npm run build
python3 tests/browser_test.py /tmp/captures private/boya-02.json    # joue toute la leçon
```

Relire aussi chaque phrase avec la photo : le contrôle ne voit pas une faute de lecture.

## Envoyer dans l'app

Avec le connecteur Supabase, projet `czslrctvatojlsxmydfq` seulement :

```sql
insert into public.documents (user_id, name, data)
select id, 'boya-02', $cours$ …le JSON du fichier… $cours$::jsonb from auth.users
on conflict (user_id, name) do update set data = excluded.data, deleted = false;

select name, md5(data::text), updated_at from public.documents where name = 'boya-02';
```

- La table `auth.users` ne contient que le compte du propriétaire. S'il y en a plusieurs, choisir le sien avant d'écrire.
- Le `md5` doit être celui du contrôle. Sinon, la copie est fausse : la refaire.
- Ne jamais modifier la ligne `progress`.
- Pour retirer un cours : `update public.documents set deleted = true where name = '…'`. Ne pas effacer la ligne.
- Pour relire une leçon déjà envoyée, par exemple sur un nouvel ordinateur : `select data from public.documents where name = 'boya-01'`.

Le propriétaire ouvre l'app, ou touche **Ajouter › Chercher les nouveaux cours**. Mettre ensuite à jour le tableau des cours dans `PROGRESS.md`.
