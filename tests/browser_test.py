"""Joue toute l'app dans un vrai navigateur : python3 tests/browser_test.py (demande Playwright).

Options : un dossier pour les captures, puis des cours JSON à jouer en plus.
"""

import concurrent.futures
import functools
import http.server
import json
import pathlib
import sys
import threading
import urllib.parse

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None

CLAUDE = """
// Compte Claude simulé : réponses tardives, base partagée, bouton du son comme sur téléphone.
const later = (ms) => new Promise((r) => setTimeout(r, ms));
window.saved = JSON.parse(sessionStorage.saved ?? '{}'); window.requests = []; window.spoken = 0;
const PATH = 'data/users/u1/spaces/v2'; let listener = null;
const emit = () => listener?.({metadata:{fromCache:false,hasPendingWrites:false},
  docs:Object.entries(saved).filter(([k]) => k.startsWith(PATH)).map(([k,v]) => ({id:k.split('/').pop(),data:()=>structuredClone(v)}))});
window.receive = (id, value) => { saved[`${PATH}/${id}`] = value; emit(); };
const sample = Object.assign(async () => ({}), {json: async (prompt, options) => {
  requests.push({images: options.images?.map((i) => [i.type, i.size]) ?? [], prompt});
  await new Promise((ok, no) => { setTimeout(ok, window.sampleDelay ?? 50); options.signal.onabort = () => no({code:'cancelled'}); });
  if (window.sampleFails) throw {code: window.sampleFails};
  return COURSE; }});
let soundHandler = () => {};
window.turnSoundOn = () => soundHandler({drawn: true, on: true});
const caps = {user:{id:async () => 'u1'}, sample,
 db:{doc:(p) => ({set:async (v) => { await later(5); saved[p] = v; sessionStorage.saved = JSON.stringify(saved); emit(); }}),
     collection:() => ({onSnapshot:(next) => { listener = next; next({metadata:{fromCache:true,hasPendingWrites:false},docs:[]}); setTimeout(emit, 100); }})},
 tts:{speak:async () => { spoken++; }, stop:async () => {}, soundButton:async () => true, onSound:(h) => { soundHandler = h; h({drawn:true,on:false}); }}};
window.claude = {use:async (n) => { await later(n === 'sample' ? 800 : 50); return caps[n] ?? null; }};
"""

# Le temps avance tout seul entre deux appuis, pour ne pas attendre la protection anti double appui.
FAST_CLOCK = "{ const real = Date.now, skew = {ms: 0}; Date.now = () => real() + skew.ms; window.skip = (ms) => { skew.ms += ms; }; }"

SOLVE = """async (mistakes) => {
  const {currentSession} = await import('/js/ui/lesson.js');
  const $ = (s) => document.querySelector(s), next = () => { skip(500); $('#primary-action').click(); };
  let wrong = 0, guard = 0;
  while (currentSession().current) {
    if (guard++ > 90) throw new Error('leçon sans fin');
    const s = currentSession(), e = s.current;
    if (e.kind === 'choice') {
      const good = e.options.findIndex(o => o.zh === e.answer);
      const miss = !e.isRetry && wrong < mistakes; if (miss) wrong++;
      $(`[data-option="${miss ? (good + 1) % e.options.length : good}"]`).click(); if (!e.checksOnTap) next();
      if (s.result !== !miss) throw new Error('mauvaise correction');
    } else if (e.kind === 'order') {
      let rest = e.answer; const used = new Set();
      while (rest) {
        const i = e.chips.map((_, i) => i).filter(i => !used.has(i) && rest.startsWith(e.chips[i].zh)).sort((a, b) => e.chips[b].zh.length - e.chips[a].zh.length)[0];
        used.add(i); rest = rest.slice(e.chips[i].zh.length); $(`[data-chip="${i}"]`).click();
      }
      next(); if (!s.result) throw new Error('phrase refusée : ' + e.answer);
    } else if (e.kind === 'pairs') {
      for (const w of e.left) for (const side of ['left', 'right']) $(`[data-side="${side}"][data-word="${w.zh}"]`).click();
    } else if (e.kind === 'write') { $('[data-action="help"]').click(); if (e.withModel) return 'write'; }
    if (e.kind === 'assemble') {
      const used = new Set(); const miss = !e.isRetry && wrong < mistakes; if (miss) wrong++;
      for (const zh of miss ? [...e.answer].reverse() : e.answer) {
        const i = e.pieces.findIndex((p, i) => p.zh === zh && !used.has(i)); used.add(i); $(`[data-piece="${i}"]`).click();
      }
      next(); if (s.result !== !miss) throw new Error('puzzle mal corrigé');
    }
    if (e.kind === 'recall') {
      next(); const miss = !e.isRetry && wrong < mistakes; if (miss) wrong++;
      $(`[data-grade="${!miss}"]`).click(); continue;
    }
    if ($('#primary-action').disabled) throw new Error('bloqué : ' + e.kind);
    next();
  }
  if (!$('.celebration')) throw new Error('pas de fin'); next(); return 'ok';
}"""


MEET_CHARACTER = """async () => {
  const {currentSession} = await import('/js/ui/lesson.js');
  const $ = (s) => document.querySelector(s), next = () => { skip(500); $('#primary-action').click(); };
  for (let e; ['story', 'assemble'].includes((e = currentSession().current).kind); next()) {
    if (e.kind === 'story') continue;
    const used = new Set();
    for (const zh of e.answer) {
      const i = e.pieces.findIndex((piece, i) => piece.zh === zh && !used.has(i));
      used.add(i); $(`[data-piece="${i}"]`).click();
    }
    next();
    if (!currentSession().result) throw new Error('puzzle refusé : ' + e.answer);
  }
}"""


def trace(page, shot=None):
    """Trace le caractère à la souris, trait par trait."""
    char = page.evaluate("async()=>(await import('/js/ui/lesson.js')).currentSession().current.char")
    page.wait_for_selector(".writing-pad svg path", state="attached")
    if page.locator(".write-actions.is-waiting").count():
        page.click(".writing-pad")  # Passe la démonstration.
    page.wait_for_selector("text=/^Trait [0-9]+ sur/")
    page.wait_for_timeout(400)
    start = page.evaluate("async()=>(await import('/js/ui/lesson.js')).currentSession().current.startAt")
    medians = json.loads((ROOT / f"strokes/{ord(char) % 64}.json").read_text())[char]["medians"][start:]
    box = page.locator(".writing-pad svg").bounding_box()
    scale = (box["width"] - 32) / 1024
    for number, points in enumerate(medians):
        path = [(box["x"] + 16 + x * scale, box["y"] + 16 + (900 - y) * scale) for x, y in points]
        page.mouse.move(*path[0])
        page.mouse.down()
        for point in path[1:]:
            page.mouse.move(*point, steps=4)
        if shot and number == len(medians) // 2:
            shot()
        page.mouse.up()
        page.wait_for_timeout(120)
    return char


def draw(page, shot=None):
    """Passe l'histoire et le puzzle, puis écrit le caractère."""
    page.evaluate(MEET_CHARACTER)
    char = trace(page, shot)
    page.wait_for_selector("#feedback:not([hidden])")
    assert page.locator(".overlay-footer.is-correct").count() == 1, f"tracé refusé : {char}"
    page.evaluate("skip(500)")
    page.click("#primary-action")


def module(page, path, expression):
    return page.evaluate(f"async()=>{{const m=await import('/js/{path}');return {expression}}}")


def unlock(page, course):
    """Fait comme si les leçons où l'on apprend étaient déjà faites."""
    page.evaluate("""(course) => { const key = 'studyai-zh-v2', saved = JSON.parse(localStorage[key]);
      for (const lesson of [7, 0, 1]) saved.progress.done[`${course}-${lesson}`] = 1;
      localStorage[key] = JSON.stringify(saved); }""", course)


def play_hanzi(page):
    """L'histoire, le puzzle, la fin à écrire, puis le caractère entier de mémoire."""
    page.evaluate("""async (hanzi) => { const m = await import('/js/ui/lesson.js'), e = await import('/js/core/exercises.js');
      const word = {zh: '航班', py: 'hángbān', fr: 'vol'}, course = {hanzi: [hanzi], words: [word]};
      const exercises = e.writingLesson([{...word, zh: '航'}], {courses: [course], progress: {hz: {}}});
      m.startLesson({exercises, onClose() {}}); }""", HANG)
    page.wait_for_selector(".hanzi-drawing path.part-1")
    shot(page, "hanzi-story")
    page.click("#primary-action")
    for zh in ("亢", "舟"):  # Mauvais ordre : la fiche revient plus tard.
        page.click(f'.pieces button:has-text("{zh}")')
    page.click("#primary-action")
    assert page.locator(".slot.is-wrong").count() == 2
    page.evaluate("skip(500)")
    page.click("#primary-action")
    draw(page, lambda: shot(page, "hanzi-finish"))
    draw(page)
    assert page.locator(".hanzi-story").count() == 1, "la fiche doit revenir après une erreur"
    page.click("#overlay-close")
    page.click("#overlay-close")


def play_course(page, course, mistakes=0):
    has_book = page.locator(f'[data-lesson="{course}-8"]').count()
    for lesson in (7, 0, 1, 2, 3, 4, 5, *([8] if has_book else [])):
        page.click(f'[data-lesson="{course}-{lesson}"]')
        assert page.evaluate(SOLVE, min(mistakes, lesson % 3)) == "ok"


def play_daily(page):
    """Fait la séance du jour, puis celle du lendemain, qui commence par se rappeler."""
    page.click('[data-subject="boya"]')
    shot(page, "daily")
    for _ in range(2):
        page.click('[data-action="daily"]')
        assert page.evaluate(SOLVE, 1) == "ok"
    page.click('[data-action="daily"]')
    while page.locator(".celebration").count() == 0:
        draw(page)
    page.click("#primary-action")
    assert page.locator("text=Une séance de plus").count() == 1
    shot(page, "daily-done")
    page.evaluate("""async () => { const p = (await import('/js/services/store.js')).getProgress();
      p.daily = {}; Object.values(p.words).forEach((m) => { m.d = '2020-01-01'; }); }""")
    page.click('[data-tab="profile"]')
    page.click('[data-tab="path"]')
    page.click('[data-action="daily"]')
    shot(page, "recall")
    assert page.evaluate(SOLVE, 1) == "ok"


def play_writing(page, course, shot=lambda: None):
    page.click(f'[data-lesson="{course}-6"]')
    draw(page, shot)
    while page.locator(".celebration").count() == 0:
        draw(page)
    page.click("#primary-action")


def test_copy(browser, url):
    """Recopie : trois fois au doigt, puis la synthèse pour le cahier."""
    lesson = json.loads((ROOT / "tests/fixtures/complete-course.json").read_text())
    course = "boya-01"
    saved = json.dumps({"progress": {}, "courses": [{**lesson, "id": course, "subject": "boya"}], "deletedIds": []})
    page = open_app(browser, url, ["window.skip = () => {};", f"localStorage['studyai-zh-v2'] ??= {json.dumps(saved)}"])
    index = "async()=>(await import('/js/ui/lesson.js')).currentSession().index"
    page.click(f'[data-copy="{course}"]')
    chars = []
    while page.locator(".celebration").count() == 0:
        for copy in (1, 2, 3):
            char = trace(page, lambda: shot(page, f"copy-{copy}") if not chars else None)
            if copy < 3:
                page.wait_for_function(f"async(before)=>await ({index})()>before", arg=len(chars) * 3 + copy - 1)
        page.wait_for_selector(".overlay-footer.is-correct")
        page.wait_for_timeout(500)
        page.click("#primary-action")
        chars.append(char)
    assert len(set(chars)) == 4, chars
    homework = page.locator(".homework-word").first
    assert "fois" in homework.inner_text()
    homework.locator("summary").click()
    homework.locator("li").first.wait_for()
    written = homework.get_attribute("data-strokes")
    strokes = [json.loads((ROOT / f"strokes/{ord(c) % 64}.json").read_text())[c]["strokes"] for c in written]
    assert homework.locator("li").count() == sum(map(len, strokes)), "une case par trait"
    assert page.evaluate("document.querySelector('#overlay-body').scrollWidth <= innerWidth")
    shot(page, "homework")
    page.click("#primary-action")
    assert "4 sur" in page.inner_text(f'[data-copy="{course}"]')


def test_digest(browser, url):
    """Le résumé du prof : des parties de 5 mots, à part du parcours."""
    digest = json.loads((ROOT / "tests/fixtures/digest.json").read_text())
    page = open_app(browser, url, [f"localStorage['studyai-zh-v2'] ??= {json.dumps(json.dumps({'progress': {}, 'courses': [digest], 'deletedIds': []}))}"])
    assert page.locator(".course-banner").count() == 0, "le résumé ne doit pas entrer dans le parcours"
    page.click('[data-tab="digest"]')
    fits = "document.documentElement.scrollWidth <= innerWidth && document.querySelector('#overlay-body').scrollWidth <= innerWidth"
    for width in (320, 390, 844):
        page.set_viewport_size({"width": width, "height": 780 if width < 800 else 390})
        assert page.evaluate(fits), width
    page.set_viewport_size({"width": 390, "height": 780})
    shot(page, "digest")

    page.click('[data-rules="1"]')
    assert "比" in page.inner_text("#overlay-body")
    shot(page, "digest-read")
    page.click("#primary-action")
    assert page.locator(".word-rows button").count() == 5
    shot(page, "digest-preview")
    assert page.evaluate(SOLVE, 1) == "ok"

    # « Partie suivante » : le mot raté revient, avec les mots pas encore vus.
    current = "import('/js/ui/lesson.js').then(({currentSession}) => currentSession().current)"
    known = module(page, "services/store.js", "m.getProgress().words")
    shown = [word["zh"] for word in page.evaluate(current)["words"]]
    missed = [zh for zh, memory in known.items() if memory["l"] == 0]
    assert shown[0] == missed[0] and len([zh for zh in shown if zh not in known]) == 2, shown
    page.click("#overlay-close")
    assert "4 sur 7" in page.inner_text('[data-play="1"]')
    assert not page.errors, page.errors


def open_app(browser, url, scripts=()):
    context = browser.new_context(viewport={"width": 390, "height": 780}, device_scale_factor=1.5, has_touch=True, service_workers="block")
    page = context.new_page()
    page.errors = []
    page.on("pageerror", lambda error: page.errors.append(str(error)))
    page.add_init_script(FAST_CLOCK)
    for script in scripts:
        page.add_init_script(script)
    page.goto(url)
    page.wait_for_selector(".empty, .course-banner")
    return page


def shot(page, name):
    if SHOTS:
        page.screenshot(path=SHOTS / f"{name}.png")


def test_inside_claude(browser, url, extra_courses):
    page = open_app(browser, url, [CLAUDE.replace("COURSE;", json.dumps(PASTED, ensure_ascii=False) + ";")])
    shot(page, "empty")
    assert page.locator(".course-banner").count() == 0, "le parcours doit être vide au départ"

    # Ouvrir Ajouter tout de suite, avant que Claude soit prêt : on voit les photos, pas le copier-coller.
    page.click('[data-action="add"]')
    assert page.locator("#photo-camera").count() == 1
    assert page.locator("#primary-action").is_disabled()
    page.set_input_files("#photo-camera", ROOT / "icon.png")
    page.set_input_files("#photo-gallery", [ROOT / "icon.png"] * 5)
    assert page.locator(".photo").count() == 4
    page.click('[data-remove-photo="0"]')
    shot(page, "photos")

    # Panne, puis nouvel essai avec les mêmes photos.
    page.evaluate("window.sampleFails = 'rate_limited'")
    page.click("#primary-action")
    page.wait_for_function("document.querySelector('.status').textContent.includes('Limite')")
    page.evaluate("window.sampleFails = null")

    # Fermer pendant l'attente, puis ouvrir autre chose : l'annulation ne doit rien casser.
    page.evaluate("window.sampleDelay = 5000")
    page.click("#primary-action")
    page.wait_for_function("requests.length === 2")
    page.click("#overlay-close")
    assert page.locator("#overlay").is_visible(), "il faut confirmer avant d'arrêter"
    page.click("#overlay-close")
    page.click('[data-action="add"]')
    page.wait_for_timeout(100)
    assert page.inner_text(".status") == ""

    page.evaluate("window.sampleDelay = 50")
    page.set_input_files("#photo-camera", ROOT / "icon.png")
    page.click("#primary-action")
    page.wait_for_selector(".word-grid")
    assert page.evaluate("requests.at(-1).images[0][0]") == "image/jpeg"
    assert page.locator("#overlay-body b:not(.gloss b)").count() == 0, "HTML d'un cours exécuté"
    page.click("#overlay-close")
    course = module(page, "services/store.js", "m.getCourses().at(-1).id")
    shot(page, "path")

    # On apprend avant d'être interrogé.
    page.click(f'[data-lesson="{course}-4"]')
    assert "Découvrir" in page.inner_text("#toast") and page.locator("#overlay").is_hidden()

    # La séance du jour apprend tout ce petit cours, donc elle ouvre ses autres leçons.
    play_daily(page)

    # Le son de Claude est coupé au départ : pinyin affiché, puis écoute une fois activé.
    page.click(f'[data-lesson="{course}-4"]')
    page.wait_for_selector("text=Quel mot se lit ainsi")
    assert "active le son" in page.inner_text("#toast")
    page.click("#overlay-close")
    page.evaluate("turnSoundOn()")
    page.click(f'[data-lesson="{course}-4"]')
    page.wait_for_selector(".listen-round")
    assert not page.locator(".option-details").first.is_visible(), "le pinyin donne la réponse"
    assert page.evaluate("spoken") >= 1
    page.click("text=Je ne peux pas écouter")
    page.wait_for_selector("text=Quel mot se lit ainsi")
    page.click("text=Remettre le son")
    page.wait_for_selector(".listen-round")
    shot(page, "listen")

    # Lecture : cacher le pinyin et la traduction, toucher pour révéler, tout écouter.
    page.click("#overlay-close")
    page.click(f'[data-read="{course}"]')
    page.click('[data-option-name="pinyin"]')
    page.click('[data-option-name="translation"]')
    first = page.locator(".reading-sentence").first
    assert not first.locator("small").first.is_visible() and not first.locator(".reading-translation").is_visible()
    first.locator(".sentence").click()
    assert first.locator("small").first.is_visible() and first.locator(".reading-translation").is_visible()
    shot(page, "reading")
    before = page.evaluate("spoken")
    page.click('[data-action="read-all"]')
    page.wait_for_function(f"spoken === {before + len(PASTED['sentences'])}")
    page.wait_for_selector("text=Tout écouter")
    page.click("#overlay-close")
    page.click(f'[data-read="{course}"]')
    assert page.locator('[data-option-name="pinyin"]').get_attribute("aria-pressed") == "false"
    page.click("#overlay-close")
    page.click(f'[data-lesson="{course}-4"]')

    # Phrase mal ordonnée : les mots mal placés sont montrés et l'ordre est expliqué.
    page.evaluate("""async () => { const m = await import('/js/ui/lesson.js'), e = await import('/js/core/exercises.js');
      const course = (await import('/js/services/store.js')).getCourses()[0];
      const sentence = {...course.sentences[1], note: 'Parce que.'};
      m.startLesson({exercises: [e.orderSentence(sentence, course)], onClose() {}});
      const chips = m.currentSession().current.chips.map(({zh}) => zh);
      for (const zh of ['很', '苹果', '便宜']) document.querySelector(`[data-chip="${chips.indexOf(zh)}"]`).click(); }""")
    page.click("#primary-action")
    assert page.locator(".answer-line .is-wrong").count() == 1
    assert "Parce que" in page.inner_text(".why")
    page.evaluate("skip(500)")
    page.click("#overlay-close")
    page.click(f'[data-lesson="{course}-4"]')

    # Double appui sur Vérifier : la correction reste affichée.
    page.click("[data-option]")
    page.evaluate("document.querySelector('#primary-action').click(); document.querySelector('#primary-action').click()")
    assert page.locator("#feedback").is_visible(), "correction sautée"
    page.click("#overlay-close")

    play_course(page, course, 2)
    play_writing(page, course, lambda: shot(page, "write"))
    page.click(f'[data-chest="c0"][data-course="{course}"]')
    page.click("#primary-action")
    page.click('[data-tab="words"]')
    page.click('[data-action="review"]')
    assert page.evaluate(SOLVE, 2) == "ok"
    page.click('[data-tab="profile"]')
    shot(page, "profile")
    page.click('[data-tab="path"]')

    play_hanzi(page)

    # Un autre appareil ajoute des cours et des XP : tout arrive sans recharger.
    for extra in extra_courses:
        page.evaluate("([id, value]) => receive(id, value)", [extra["id"], extra])
        page.wait_for_selector(f'[data-read="{extra["id"]}"]')
        play_course(page, extra["id"], 1)
        play_writing(page, extra["id"])
    page.evaluate("receive('progress', {...saved['data/users/u1/spaces/v2/progress'], xp: 5000})")
    page.wait_for_function("document.querySelector('#xp').textContent === '5000'")

    page.click(f'[data-read="{course}"]')
    page.click('[data-action="delete"]')
    page.click('[data-action="delete"]')
    page.wait_for_timeout(200)
    assert page.evaluate(f"saved['data/users/u1/spaces/v2/{course}'].deleted") is True
    page.evaluate("localStorage.clear()")
    page.reload()
    page.wait_for_function("document.querySelector('#xp').textContent === '5000'")
    assert page.locator(f'[data-read="{course}"]').count() == 0, "cours supprimé revenu"
    page.wait_for_timeout(200)
    assert module(page, "services/store.js", "m.getSyncStatus()") == "synced"
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    page.emulate_media(color_scheme="dark")
    shot(page, "dark")
    assert not page.errors, page.errors


def test_outside_claude(browser, url):
    page = open_app(browser, url)
    page.click('[data-subject="speaking"]')
    shot(page, "subject-empty")
    page.click('[data-tab="add"]')
    page.click("summary")
    page.fill("#course-answer", "n'importe quoi")
    page.click('[data-action="paste"]')
    assert "Je ne reconnais pas" in page.inner_text(".status")
    page.fill("#course-answer", f"Voici :\n```json\n{json.dumps(PASTED, ensure_ascii=False)}\n```")
    page.click('[data-action="paste"]')
    page.wait_for_selector(".word-grid")
    page.click("#overlay-close")
    course = module(page, "services/store.js", "m.getCourses()[0].id")
    assert module(page, "services/store.js", "m.getCourses()[0].subject") == "speaking"
    shot(page, "subject")
    page.click(f'[data-lesson="{course}-7"]')
    page.wait_for_selector(".learn-card .gloss")
    shot(page, "learn-sentence")
    page.click("#overlay-close")
    play_course(page, course, 1)
    page.click(f'[data-lesson="{course}-0"]')
    page.wait_for_selector(".learn-example")
    shot(page, "learn-word")
    page.click("#overlay-close")
    xp = page.inner_text("#xp")
    page.reload()
    page.wait_for_selector(".course-banner")
    assert page.inner_text("#xp") == xp, "progression perdue"

    # Tracés impossibles à charger : la leçon se termine quand même.
    page.route("**/strokes/*", lambda route: route.abort())
    page.reload()
    page.wait_for_selector(".course-banner")
    page.click(f'[data-lesson="{course}-6"]')
    page.wait_for_selector(".celebration")
    assert not page.errors, page.errors


HANG = {
    "char": "航", "py": "háng", "fr": "naviguer", "story": "Un bateau.", "isTrick": False,
    "parts": [
        {"zh": "舟", "py": "zhōu", "fr": "bateau", "strokes": [0, 1, 2, 3, 4, 5]},
        {"zh": "亢", "py": "kàng", "fr": "son", "strokes": [6, 7, 8, 9]},
    ],
}

PASTED = {
    "title": {"zh": "买水果", "py": "mǎi shuǐguǒ", "fr": "Acheter des fruits"},
    "sentences": [
        {"zh": "我去超市买水果。", "py": "Wǒ qù chāoshì mǎi shuǐguǒ.", "fr": "Je vais acheter des fruits."},
        {"zh": "苹果很便宜。", "py": "Píngguǒ hěn piányi.", "fr": "Les pommes sont bon marché."},
        {"zh": "香蕉也很好吃。", "py": "Xiāngjiāo yě hěn hǎochī.", "fr": "Les bananes sont bonnes aussi."},
        {"zh": "他喜欢喝牛奶。", "py": "Tā xǐhuan hē niúnǎi.", "fr": "Il aime le lait."},
    ],
    "words": [
        {"zh": "水果", "py": "shuǐguǒ", "fr": "fruits"},
        {"zh": "苹果", "py": "píngguǒ", "fr": "pomme"},
        {"zh": "香蕉", "py": "xiāngjiāo", "fr": "banane"},
        {"zh": "牛奶", "py": "niúnǎi", "fr": "lait"},
    ],
    "grammar": [],
}


class FakeSupabase:
    """Imite ce que l'app utilise de Supabase : connexion, jetons à usage unique, documents."""

    def __init__(self):
        self.documents, self.refresh_tokens, self.clock, self.is_down = {}, {"r0"}, 0, False
        self.reminders = set()

    def put(self, name, data, deleted=False):
        self.clock += 1
        self.documents[name] = {"name": name, "data": data, "deleted": deleted, "updated_at": f"v{self.clock}"}
        return self.documents[name]

    def handle(self, route):
        request, url = route.request, urllib.parse.urlparse(route.request.url)
        query = urllib.parse.parse_qs(url.query)
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"}
        if self.is_down:
            return route.abort()
        if request.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        status, answer = self.answer(request, url.path, query)
        return route.fulfill(status=status, headers=headers, body=json.dumps(answer))

    def answer(self, request, path, query):
        body = json.loads(request.post_data or "{}")
        if path.endswith("/token"):
            if query["grant_type"] == ["password"] and body["password"] != "bon":
                return 400, {}
            if query["grant_type"] == ["refresh_token"]:
                if body["refresh_token"] not in self.refresh_tokens:
                    return 400, {}
                self.refresh_tokens.remove(body["refresh_token"])
            self.clock += 1
            self.refresh_tokens.add(f"r{self.clock}")
            # Jeton presque périmé : chaque appel doit le renouveler.
            return 200, {"access_token": "a", "refresh_token": f"r{self.clock}", "expires_in": 5, "user": {"email": "moi@exemple.fr"}}
        if path.endswith("/functions/v1/reminders"):
            return 200, {"publicKey": "cle"}
        if path.endswith("/logout"):
            return 200, {}
        if request.headers.get("authorization") != "Bearer a":
            return 401, {}
        if path.endswith("/reminders"):
            if request.method == "DELETE":
                self.reminders.discard(query["endpoint"][0].removeprefix("eq."))
            else:
                self.reminders.add(body["endpoint"])
            return 200, []
        if request.method == "POST":
            return 201, [self.put(body["name"], body["data"], body["deleted"])]
        rows = list(self.documents.values())
        if "name" in query:
            names = [name.strip('"') for name in query["name"][0][4:-1].split(",")]
            rows = [row for row in rows if row["name"] in names]
        return 200, [{field: row[field] for field in query["select"][0].split(",")} for row in rows]


def test_account(browser, url):
    """Deux téléphones sur le même compte, une coupure, puis une leçon ajoutée par Claude."""
    supabase = FakeSupabase()
    comes_back = "document.dispatchEvent(new Event('visibilitychange'))"

    def open_phone():
        page = open_app(browser, url)
        page.context.route("https://*.supabase.co/**", supabase.handle)
        return page

    def sign_in(page, password):
        page.fill("#account-email", "moi@exemple.fr")
        page.fill("#account-password", password)
        page.click("#primary-action")

    first = open_phone()
    module(first, "services/store.js", "m.addCourse({...%s, id: 'c1', subject: 'boya', glossary: [], hanzi: []})" % json.dumps(PASTED))
    first.evaluate("async()=>{const m=await import('/js/services/store.js');m.getProgress().xp=70;m.saveProgress()}")
    first.click('[data-tab="profile"]')
    first.click('[data-action="sign-in"]')
    shot(first, "sign-in")
    sign_in(first, "mauvais")
    first.wait_for_selector("text=incorrect")
    sign_in(first, "bon")
    first.wait_for_selector("text=Connecté : moi@exemple.fr")
    first.wait_for_timeout(300)
    assert set(supabase.documents) == {"progress", "c1"} and supabase.documents["progress"]["data"]["xp"] == 70
    shot(first, "account")

    # Nouveau téléphone, ou navigateur nettoyé : tout revient.
    second = open_phone()
    second.click('[data-tab="profile"]')
    second.click('[data-action="sign-in"]')
    sign_in(second, "bon")
    second.wait_for_function("document.querySelector('#xp').textContent === '70'")
    second.click('[data-tab="path"]')
    second.wait_for_selector('[data-read="c1"]')

    # Le second avance sans réseau pendant que le premier avance aussi : rien ne se perd.
    supabase.is_down = True
    second.evaluate("async()=>{const m=await import('/js/services/store.js');m.getProgress().words['水果']={l:1,d:'2099-01-01',t:5};m.saveProgress()}")
    second.wait_for_timeout(200)
    supabase.is_down = False
    first.evaluate("async()=>{const m=await import('/js/services/store.js');m.getProgress().words['苹果']={l:1,d:'2099-01-01',t:6};m.saveProgress()}")
    first.wait_for_timeout(300)
    second.evaluate(comes_back)
    second.wait_for_timeout(600)
    assert set(supabase.documents["progress"]["data"]["words"]) == {"水果", "苹果"}, "progression perdue"

    # Claude complète la leçon dans la base : elle change sur le téléphone.
    lesson = json.loads(json.dumps(supabase.documents["c1"]["data"]))
    lesson["title"]["fr"] = "Leçon complète"
    supabase.put("c1", lesson)
    first.evaluate(comes_back)
    first.click('[data-tab="path"]')
    first.wait_for_selector("text=Leçon complète")

    # Une nouvelle leçon privée : le bouton la trouve, et ses tracés sont gardés pour écrire sans réseau.
    fish = {"zh": "鱼", "py": "yú", "fr": "poisson"}
    private = {**lesson, "id": "privee", "title": {**lesson["title"], "fr": "Leçon privée"}, "words": [*lesson["words"], fish]}
    private["sentences"] = [*lesson["sentences"], {"zh": "我喜欢吃鱼。", "py": "Wǒ xǐhuan chī yú.", "fr": "J’aime manger du poisson."}]
    supabase.put("privee", private)
    # Des leçons ajoutées dans le désordre se rangent par numéro.
    for number in ("15", "02", "10"):
        supabase.put(f"boya-{number}", {**lesson, "id": f"boya-{number}"})
    # Une note de classe arrive avec elle : rangée dans sa matière, hors du parcours, et révisable.
    note = json.loads((ROOT / "tests/fixtures/class-note.json").read_text())
    supabase.put(note["id"], note)
    first.click('[data-tab="add"]')
    with first.expect_response(f"**/strokes/{ord('鱼') % 64}.json"):
        first.click("#primary-action")
        first.wait_for_selector('[data-read="privee"]')
    numbers = first.locator(".lesson-number").all_inner_texts()
    assert numbers == ["Leçon 2", "Leçon 10", "Leçon 15"], numbers
    shot(first, "lesson-order")
    first.click('[data-goto="boya-10"]')
    first.wait_for_timeout(300)
    top = first.locator("#course-boya-10 .course-banner").bounding_box()["y"]
    assert 0 <= top < 200, f"la leçon choisie n'est pas en haut : {top}"
    shot(first, "lesson-goto")
    assert first.locator("[data-note]").count() == 0, "la note n'est pas dans la bonne matière"
    first.click('[data-subject="listening"]')
    shot(first, "notes")
    assert first.locator("[data-lesson]").count() == 0, "une note n'a pas de parcours"
    first.click(f'[data-note="{note["id"]}"]')
    shot(first, "note")
    first.click("#primary-action")
    assert first.evaluate(SOLVE, 1) == "ok"
    first.click('[data-tab="words"]')
    first.wait_for_selector("text=huòzhě")

    first.click('[data-tab="profile"]')
    earned = first.inner_text("#xp")
    first.click('[data-action="sign-out"]')
    first.wait_for_selector('[data-action="sign-in"]')
    assert first.inner_text("#xp") == earned, "la déconnexion ne doit rien effacer"
    assert not first.errors and not second.errors, first.errors + second.errors


PUSH = """
// Notifications simulées : le vrai service d'Apple ou de Google n'est pas appelé.
window.permission = 'default';
const subscription = {endpoint: 'https://web.push.apple.com/abc', unsubscribe: async () => { window.current = null; }};
window.current = null;
Object.defineProperty(navigator, 'serviceWorker', {value: {register: async () => {}, ready: Promise.resolve({pushManager: {
  getSubscription: async () => window.current,
  subscribe: async ({applicationServerKey}) => { if (applicationServerKey !== 'cle') throw new Error('clé'); return window.current = subscription; }}})}});
window.PushManager = class {};
window.Notification = {get permission() { return window.permission; }, requestPermission: async () => window.permission = window.nextPermission ?? 'granted'};
"""


def test_reminders(browser, url):
    """Les rappels : cachés sans compte, activés, coupés, puis bloqués par le téléphone."""
    supabase = FakeSupabase()
    page = open_app(browser, url, [PUSH])
    page.context.route("https://*.supabase.co/**", supabase.handle)
    page.click('[data-tab="profile"]')
    assert page.locator('[data-action="reminders"]').count() == 0, "les rappels demandent un compte"
    page.click('[data-action="sign-in"]')
    page.fill("#account-email", "moi@exemple.fr")
    page.fill("#account-password", "bon")
    page.click("#primary-action")
    page.wait_for_selector("text=Activer les rappels")
    shot(page, "reminders-off")

    supabase.is_down = True
    page.click('[data-action="reminders"]')
    page.wait_for_selector("text=Pas de réponse")
    assert page.evaluate("window.current") is None and not supabase.reminders
    supabase.is_down = False

    page.click('[data-action="reminders"]')
    page.wait_for_selector("text=Couper les rappels")
    assert supabase.reminders == {"https://web.push.apple.com/abc"}
    shot(page, "reminders-on")
    page.click('[data-action="reminders"]')
    page.wait_for_selector("text=Activer les rappels")
    page.wait_for_timeout(200)
    assert not supabase.reminders and page.evaluate("window.current") is None

    page.evaluate("window.nextPermission = 'denied'")
    page.click('[data-action="reminders"]')
    page.wait_for_selector("text=Les notifications sont bloquées")
    assert not page.errors, page.errors


def check_update(page, server):
    """Une nouvelle version s'installe toute seule, mais attend la fin de la leçon."""
    old = page.locator('meta[name="version"]').get_attribute("content")
    built = (ROOT / "dist/index.html").read_text()
    server.pages = {
        "/": built.replace(old, "nouvelle"),
        "/version.json": json.dumps({"page": "nouvelle", "courses": "x"}),
    }
    comes_back = "const real = Date.now; Date.now = () => real() + 60000; document.dispatchEvent(new Event('visibilitychange'))"
    page.click('[data-tab="add"]')
    with page.expect_response(lambda response: response.url == server.url):
        page.evaluate(comes_back)
    page.wait_for_timeout(300)
    assert page.locator('meta[name="version"]').get_attribute("content") == old, "rechargée trop tôt"
    page.click("#overlay-close")
    page.wait_for_selector('meta[name="version"][content="nouvelle"]', state="attached")
    page.wait_for_selector("text=App mise à jour")
    page.wait_for_load_state("networkidle")


def test_built_site_offline(browser, server, extra_courses):
    """Le site construit : réseau lent la première fois, puis plus de réseau du tout."""
    context = browser.new_context(viewport={"width": 390, "height": 780})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    server.courses = json.dumps([{**PASTED, "id": "publie1"}], ensure_ascii=False)
    page.goto(server.url)
    page.wait_for_selector('[data-read="publie1"]')
    page.evaluate("navigator.serviceWorker.ready")
    page.reload()
    page.wait_for_selector('[data-read="publie1"]')
    page.wait_for_load_state("networkidle")

    # Un nouveau cours publié arrive avec le bouton, et un cours supprimé ne revient pas.
    published = [{**PASTED, "id": "publie1"}, {**PASTED, "id": "publie2", "subject": "listening"}, *extra_courses]
    server.courses = json.dumps(published, ensure_ascii=False)
    page.click('[data-tab="add"]')
    page.click("#primary-action")
    page.wait_for_selector('[data-read="publie2"]')
    assert page.locator('[data-subject="listening"][aria-current]').count() == 1, "la matière du cours reçu doit s'ouvrir"
    assert page.locator('[data-read="publie1"]').count() == 0, "cours d'une autre matière affiché"
    page.click('[data-subject="boya"]')
    assert page.locator('[data-read="publie2"]').count() == 0, "cours d'une autre matière affiché"
    page.click('[data-read="publie1"]')
    page.click('[data-action="delete"]')
    page.click('[data-action="delete"]')
    page.wait_for_load_state("networkidle")

    unlock(page, "publie2")
    check_update(page, server)
    context.set_offline(True)
    server.is_down = True
    page.reload()
    page.click('[data-subject="listening"]')
    page.wait_for_selector('[data-read="publie2"]')
    assert page.locator('[data-read="publie1"]').count() == 0, "cours supprimé revenu"
    page.click('[data-lesson="publie2-6"]')
    page.wait_for_selector(".writing-pad svg path", state="attached")
    page.wait_for_timeout(300)
    assert page.locator(".writing-pad.is-loading").count() == 0, "tracé absent sans réseau"
    page.click("#overlay-close")
    page.click('[data-tab="add"]')
    shot(page, "receive")
    page.click("#primary-action")
    page.wait_for_selector("text=Pas de nouveau cours")
    assert not errors, errors


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if getattr(self.server, "is_down", False):
            return self.send_error(503)
        path = self.path.split("?")[0]
        pages = {"/courses.json": getattr(self.server, "courses", None), **getattr(self.server, "pages", {})}
        if pages.get(path) is not None:
            body = pages[path].encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html" if path == "/" else "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            return self.wfile.write(body)
        return super().do_GET()

    def log_message(self, *_args):
        pass


def serve(directory):
    handler = functools.partial(QuietHandler, directory=directory)
    server = http.server.ThreadingHTTPServer(("localhost", 0), handler)
    server.url = f"http://localhost:{server.server_port}/"
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def on_source(test, *arguments):
    """Joue un test sur les modules du dépôt."""
    server = serve(ROOT)
    server.courses = "[]"  # Les vrais cours ne doivent pas changer le test.
    in_browser(test, server.url + "index.html", *arguments)


def in_browser(test, *arguments):
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch()
        test(chromium, *arguments)
        chromium.close()


def on_built_site(extra):
    in_browser(test_built_site_offline, serve(ROOT / "dist"), extra)


def run_all(extra):
    """Chaque partie a son navigateur et son serveur : elles se jouent en même temps."""
    parts = {
        "hors de Claude": (on_source, test_outside_claude),
        "compte et sauvegarde": (on_source, test_account),
        "rappels": (on_source, test_reminders),
        "recopier": (on_source, test_copy),
        "résumé du prof": (on_source, test_digest),
        "dans Claude": (on_source, test_inside_claude, extra),
    }
    if (ROOT / "dist").exists():
        parts["site construit, sans réseau"] = (on_built_site, extra)
    failures = 0
    # Les tests attendent plus qu'ils ne calculent : un processus par partie suffit largement.
    with concurrent.futures.ProcessPoolExecutor(max_workers=len(parts)) as pool:
        names = {pool.submit(*part): name for name, part in parts.items()}
        for future in concurrent.futures.as_completed(names):
            error = future.exception()
            failures += error is not None
            print(f"ÉCHEC {names[future]}\n{error.__cause__ or error}" if error else f"OK {names[future]}", flush=True)
    return failures


if __name__ == "__main__":
    sys.exit(run_all([json.loads(pathlib.Path(path).read_text()) for path in sys.argv[2:]]))
