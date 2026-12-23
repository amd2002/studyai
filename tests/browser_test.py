"""Joue toute l'app dans un vrai navigateur : python3 tests/browser_test.py (demande Playwright)."""

import functools
import http.server
import json
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None

CLAUDE = """
window.saved = {};
const course = {title:{zh:'<b>买水果',py:'mǎi shuǐguǒ',fr:'Acheter des fruits'},
 sentences:[{zh:'我去超市买水果。',py:'Wǒ qù chāoshì mǎi shuǐguǒ.',fr:'Je vais acheter des fruits.'},
 {zh:'苹果很便宜。',py:'Píngguǒ hěn piányi.',fr:'Les pommes sont bon marché.'},
 {zh:'香蕉也很好吃。',py:'Xiāngjiāo yě hěn hǎochī.',fr:'Les bananes sont bonnes aussi.'},
 {zh:'他喜欢喝牛奶。',py:'Tā xǐhuan hē niúnǎi.',fr:'Il aime le lait.'}],
 words:[['水果','shuǐguǒ','fruits'],['苹果','píngguǒ','pomme'],['香蕉','xiāngjiāo','banane'],['牛奶','niúnǎi','lait'],['超市','chāoshì','supermarché']],
 grammar:[{pattern:'也 + verbe',py:'yě',fr:'Aussi.',keyword:'也',sentence:2}]};
window.course = course;
const legacy = {id:'old1',title:'老课',title_py:'lǎo kè',title_fr:'Ancien cours',sentences:course.sentences.map(s=>[s.zh,s.py,s.fr]),words:course.words,grammar:[]};
const docs = [{id:'progress',data:()=>({xp:40,days:{},done:{'s1-0':1},words:{},hz:{}})},{id:'old1',data:()=>legacy}];
const sample = Object.assign(async()=>({}),{limits:async()=>({images:{maxCount:4}}),json:async()=>course});
const caps = {db:{doc:p=>({set:async v=>{saved[p]=v}}),collection:()=>({get:async()=>({metadata:{fromCache:false},docs})})},
 user:{id:async()=>'u1'},tts:{speak:async()=>{},stop(){}},sample};
window.claude = {use:async n=>caps[n]??null};
"""

SOLVE = """async (mistakes) => {
  const {currentSession} = await import('/js/ui/lesson.js');
  const $ = (s) => document.querySelector(s), next = () => $('#primary-action').click();
  let wrong = 0, guard = 0;
  while (currentSession().current) {
    if (guard++ > 90) throw new Error('leçon sans fin');
    const s = currentSession(), e = s.current;
    if (e.kind === 'choice') {
      const good = e.options.findIndex(o => o.zh === e.answer);
      const miss = !e.isRetry && wrong < mistakes; if (miss) wrong++;
      $(`[data-option="${miss ? (good + 1) % 4 : good}"]`).click(); next();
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
    if ($('#primary-action').disabled) throw new Error('bloqué : ' + e.kind);
    next();
  }
  if (!$('.celebration')) throw new Error('pas de fin'); next(); return 'ok';
}"""


def draw(page, shot=None):
    """Trace le caractère demandé avec la souris, trait par trait."""
    char = page.evaluate("async()=>(await import('/js/ui/lesson.js')).currentSession().current.char")
    page.wait_for_selector(".writing-pad svg path", state="attached")
    page.wait_for_timeout(400)
    medians = json.loads((ROOT / f"strokes/{ord(char) % 64}.json").read_text())[char]["medians"]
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
    page.wait_for_selector("#feedback:not([hidden])")
    assert page.locator(".overlay-footer.is-correct").count() == 1, f"tracé refusé : {char}"
    page.click("#primary-action")


def run(browser, url, in_claude):
    context = browser.new_context(viewport={"width": 390, "height": 780}, device_scale_factor=1.5)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    if in_claude:
        page.add_init_script(CLAUDE)
    page.goto(url)
    page.wait_for_timeout(500)

    def shot(name):
        if SHOTS and in_claude:
            page.screenshot(path=SHOTS / f"{name}.png")

    shot("home")
    for course in ("s1", "s2", "s3", "s4"):
        for lesson in range(6):
            page.click(f'[data-lesson="{course}-{lesson}"]')
            assert page.evaluate(SOLVE, lesson % 3) == "ok"
    page.click('[data-lesson="s1-6"]')
    draw(page, lambda: shot("write"))
    while page.locator(".celebration").count() == 0:
        draw(page)
    page.click("#primary-action")
    page.click('[data-chest="c0"][data-course="s1"]')
    page.wait_for_timeout(600)
    shot("chest")
    page.click("#primary-action")
    page.click('[data-tab="profile"]')
    shot("profile")
    page.click('[data-tab="words"]')
    shot("words")
    page.click('[data-action="review"]')
    assert page.evaluate(SOLVE, 2) == "ok"

    page.click('[data-tab="add"]')
    if in_claude:
        page.fill("#course-text", "买水果")
        shot("add")
        page.click("#primary-action")
    else:
        page.fill("#course-answer", "n'importe quoi")
        page.click("#primary-action")
        assert "Je ne reconnais pas" in page.inner_text(".status")
        course = json.dumps(PASTED, ensure_ascii=False)
        page.fill("#course-answer", f"Voici :\n```json\n{course}\n```")
        page.click("#primary-action")
    page.wait_for_selector(".word-grid")
    assert page.locator("#overlay-body b").count() == 0, "HTML d'un cours exécuté"
    page.click("#overlay-close")
    page.click('[data-tab="path"]')
    new = page.evaluate("async()=>(await import('/js/services/store.js')).getCourses().at(-1).id")
    for lesson in range(6):
        page.click(f'[data-lesson="{new}-{lesson}"]')
        assert page.evaluate(SOLVE, 0) == "ok"

    if in_claude:
        saved = page.evaluate("saved")
        assert "data/users/u1/progress" in saved and f"data/users/u1/{new}" in saved
        assert page.locator('[data-read="old1"]').count() == 1, "ancien cours perdu"
        assert "synced" == page.evaluate("async()=>(await import('/js/services/store.js')).getSyncStatus()")
    page.click(f'[data-read="{new}"]')
    page.click('[data-action="delete"]')
    page.click('[data-action="delete"]')
    assert page.locator(f'[data-read="{new}"]').count() == 0
    xp = page.inner_text("#xp")
    page.reload()
    page.wait_for_timeout(500)
    assert page.inner_text("#xp") == xp, "progression perdue"
    assert page.locator(f'[data-read="{new}"]').count() == 0, "cours supprimé revenu"
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    page.emulate_media(color_scheme="dark")
    shot("dark")
    assert not errors, errors
    context.close()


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


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


if __name__ == "__main__":
    server = http.server.ThreadingHTTPServer(("", 0), functools.partial(QuietHandler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    address = f"http://localhost:{server.server_port}/index.html"
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch()
        for claude in (False, True):
            run(chromium, address, claude)
            print("OK", "dans Claude" if claude else "hors de Claude")
        chromium.close()
