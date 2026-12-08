#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Baut das Buch (kostenlose PDF) aus den Guide-Seiten, in A4 und US Letter.

    python3 tools/build_pdf.py              # alles, was sich geändert hat
    python3 tools/build_pdf.py --force      # alles neu
    python3 tools/build_pdf.py --lang en    # nur eine Sprache

Quelle sind dieselben Dateien wie für die Website (index.html, guide-xx.html, assets/).
Jede Textänderung am Guide landet also beim nächsten Bau im Buch. tools/build_deploy.py
ruft dieses Skript bei jedem Deploy-Bau auf; ohne Änderung ist es in einer Sekunde fertig.

Idee: Jede Seite wird einmal für eine Fläche gesetzt, die auf beide Formate passt
(210 x 279,4 mm). A4 bekommt oben und unten mehr Rand, Letter links und rechts.
So haben beide PDFs dieselben Zeilenumbrüche, dieselbe Seitenzahl, dieselben Seitennummern.

Ablage:
  print/book.css       Gestaltung (für beide Formate)
  print/strings.json   die wenigen Texte, die es nur im Buch gibt (pro Sprache)
  print/images/        Bilder in Druckauflösung; gleicher Dateiname wie in assets/ ersetzt das Web-Bild
  print/emoji/         Emoji als Bild (Twemoji, CC BY 4.0), wird bei Bedarf ergänzt
  book/                fertige PDFs; book/build/ Zwischendateien, Vorschaubilder, Prüfbericht

Druckmaschine: WeasyPrint (pip). Fehlt sie, wird sie einmal nachinstalliert.
"""
import argparse, glob, hashlib, html, io, json, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRINT = os.path.join(ROOT, "print")
OUT = os.path.join(ROOT, "book")
BUILD = os.path.join(OUT, "build")
SITE = "https://gr4ai.org/"

LANGS = {"en": "index.html", "de": "guide-de.html", "fr": "guide-fr.html",
         "es": "guide-es.html", "pt": "guide-pt.html", "el": "guide-el.html",
         "it": "guide-it.html", "pl": "guide-pl.html"}

# Gemeinsame Fläche beider Formate und die Ränder darin (mm)
BOX_W, BOX_H = 210.0, 279.4
M_TOP, M_BOTTOM, M_SIDE = 18.0, 20.0, 17.0
SIZES = {"a4": (210.0, 297.0), "letter": (215.9, 279.4)}

# Prototyp: nur diese Teile. Für das ganze Buch MODE = "full".
MODE = "full"
PROTO = ["ch1", "ch12", "guide-glossary"]

def part_of(n):          # Buchteile wie auf der Website: 1–5 türkis, 6–10 gelb, 11–15 rot
    return 1 if n <= 5 else 2 if n <= 10 else 3

# ---------------------------------------------------------------- Abhängigkeiten
def ensure_deps():
    need = {"weasyprint": "weasyprint", "bs4": "beautifulsoup4", "segno": "segno", "brotli": "brotli"}
    missing = []
    for mod, pkg in need.items():
        try: __import__(mod)
        except ImportError: missing.append(pkg)
    if missing:
        print("Buch: installiere", ", ".join(missing), "…")
        subprocess.run([sys.executable, "-m", "pip", "install", "--user", "-q"] + missing, check=True)
        import site, importlib
        p = site.getusersitepackages()
        if p not in sys.path: sys.path.insert(0, p)
        importlib.invalidate_caches()

# ---------------------------------------------------------------- Hilfen
def esc(s): return html.escape(s, quote=True)

def img_src(src):
    """Druckbild aus print/images/ bevorzugen, sonst das Web-Bild."""
    if not src: return src
    name = os.path.basename(src.split("?")[0])
    hi = os.path.join(PRINT, "images", name)
    return "print/images/" + name if os.path.exists(hi) else src

def inner(tag):
    return "".join(str(c) for c in tag.contents).strip()

def var_color(style):
    m = re.search(r"var\(--([a-z]+)\)", style or "")
    return m.group(1) if m else "teal"

# ---------------------------------------------------------------- Emoji
EMOJI_DIR = os.path.join(PRINT, "emoji")
_tw_pkg = None

def _twemoji_pkg():
    """Twemoji-Paket einmal von npm holen, falls ein Emoji fehlt."""
    global _tw_pkg
    if _tw_pkg is None:
        _tw_pkg = ""
        try:
            d = tempfile.mkdtemp()
            subprocess.run(["npm", "pack", "@twemoji/svg", "--silent"], cwd=d, check=True, capture_output=True)
            tgz = glob.glob(os.path.join(d, "*.tgz"))[0]
            subprocess.run(["tar", "xzf", tgz], cwd=d, check=True)
            _tw_pkg = os.path.join(d, "package")
        except Exception as e:
            print("  Emoji-Paket nicht erreichbar:", e)
    return _tw_pkg

def emoji_file(seq):
    cps = [ord(c) for c in seq]
    names = ["-".join("%x" % c for c in cps), "-".join("%x" % c for c in cps if c != 0xFE0F)]
    for n in names:
        p = os.path.join(EMOJI_DIR, n + ".svg")
        if os.path.exists(p): return p
    pkg = _twemoji_pkg()
    for n in names:
        if pkg and os.path.exists(os.path.join(pkg, n + ".svg")):
            os.makedirs(EMOJI_DIR, exist_ok=True)
            shutil.copy(os.path.join(pkg, n + ".svg"), os.path.join(EMOJI_DIR, n + ".svg"))
            return os.path.join(EMOJI_DIR, n + ".svg")
    return None

def _is_emoji_start(s, i):
    c = ord(s[i])
    if 0x1F000 <= c <= 0x1FAFF: return True
    if (0x2600 <= c <= 0x27BF or 0x2B00 <= c <= 0x2BFF or c in (0x2122, 0x2139, 0x231A, 0x231B, 0x23F0, 0x23F3)) \
       and i + 1 < len(s) and ord(s[i + 1]) == 0xFE0F: return True
    if 0x2600 <= c <= 0x26FF and c in (0x2600, 0x2601, 0x26A1, 0x26BD, 0x2614, 0x2615, 0x267B, 0x26A0, 0x2705): return True
    return False

def emojify(text):
    """Text -> HTML, Emoji als <img class="emo">."""
    out, i, n = [], 0, len(text)
    while i < n:
        if _is_emoji_start(text, i):
            j = i + 1
            while j < n:                                   # Folge: FE0F, Hautton, ZWJ + nächstes Zeichen, Keycap
                c = ord(text[j])
                if c in (0xFE0F, 0x20E3) or 0x1F3FB <= c <= 0x1F3FF or 0xE0020 <= c <= 0xE007F: j += 1
                elif c == 0x200D and j + 1 < n: j += 2
                elif 0x1F1E6 <= ord(text[i]) <= 0x1F1FF and 0x1F1E6 <= c <= 0x1F1FF and j == i + 1: j += 1
                else: break
            seq = text[i:j]
            f = emoji_file(seq)
            if f:
                out.append('<img class="emo" alt="" src="print/emoji/%s"/>' % os.path.basename(f))
            else:
                out.append(esc(seq))
            i = j
        else:
            out.append(esc(text[i])); i += 1
    return "".join(out)

def emojify_html(fragment):
    from bs4 import BeautifulSoup, NavigableString
    soup = BeautifulSoup(fragment, "html.parser")
    for t in list(soup.find_all(string=True)):
        if t.parent and t.parent.name in ("style", "script", "title"): continue
        if any(_is_emoji_start(t, k) for k in range(len(t))):
            t.replace_with(BeautifulSoup(emojify(str(t)), "html.parser"))
    return str(soup)

# ---------------------------------------------------------------- QR
def qr(url):
    import segno
    return segno.make(url, error="m").svg_data_uri(scale=4, border=0, dark="#15171A")

def page_url(lang, anchor):
    f = LANGS[lang]
    return SITE + ("" if f == "index.html" else f) + "#" + anchor

# ---------------------------------------------------------------- Umbau der Guide-Bausteine
UNHANDLED = set()

def clean(tag):
    """Kopie eines Bausteins ohne Bedienteile; Glossar-Links bleiben (als Links im PDF)."""
    from bs4 import BeautifulSoup
    t = BeautifulSoup(str(tag), "html.parser")
    for x in t.select("script, style, button, .quiz-hint, .career-hint, .flip-hint, [aria-hidden=true].compare-arrow"):
        x.decompose()
    for x in t.find_all(True):
        for a in ("onclick", "loading", "decoding", "srcset", "sizes", "style", "fetchpriority", "data-find", "role"):
            if a in x.attrs: del x.attrs[a]
        if x.name == "a" and "glossary-link" in (x.get("class") or []):
            x["class"] = ["gl"]
        if x.name == "img":
            x["src"] = img_src(x.get("src"))
    return str(t)

def speech(node, part):
    face = node.find("img")
    bubble = node.select_one(".quiz-bubble") or node
    for h in bubble.select(".quiz-hint"): h.decompose()
    face_html = '<img class="face" src="%s" alt="%s"/>' % (esc(img_src(face["src"])), esc(face.get("alt", ""))) if face else ""
    return '<div class="speech">%s<div class="bubble">%s</div></div>' % (face_html, clean(bubble).replace('class="quiz-bubble', 'class="b-in'))

ANSWERS = []     # Lösungsteil hinten im Buch: (Quiz-ID, Kapitel-ID, Kapitelnr., Teil, Frage, richtige Antwort, Erklärung, Label)
CURRENT = {}

def quiz(node, part, S):
    card = node.select_one(".quiz-card")
    bubble = card.select_one(".quiz-bubble") if card else None
    question = ""
    if bubble:
        ps = [p for p in bubble.find_all("p") if "quiz-hint" not in (p.get("class") or [])]
        if ps: question = inner(ps[-1])
    head = speech(card, part) if card else ""
    opts = node.select(".quiz-option")
    ans = node.select_one(".quiz-answer-bubble")
    li = "".join('<li><span class="tick"></span><span>%s</span></li>' % inner(o) for o in opts)
    see = ""
    if ans or opts:
        qid = "q-%s-%d" % (CURRENT.get("id", "x"), sum(1 for a in ANSWERS if a[1] == CURRENT.get("id")) + 1)
        label_t, expl = "Answer", ""
        if ans:
            label = ans.find("strong"); label_t = label.get_text(strip=True) if label else label_t
            if label: label.decompose()
            expl = " ".join(clean(p)[3:-4] for p in ans.find_all("p"))
        right = " / ".join(inner(o) for o in opts if o.get("data-correct") == "true")
        ANSWERS.append((qid, CURRENT.get("id"), CURRENT.get("n"), part, question, right, expl, label_t))
        see = '<p class="q-see"><a href="#a-%s">%s</a></p>' % (qid, esc(S["answer_on"]))
    do = '<p class="q-do">%s %s</p>' % (emojify("✏️"), esc(S["tick"])) if opts else ""
    return ('<div class="sh quiz" id="%s"><div class="sh-in quiz-in">%s%s<ul class="q-opts">%s</ul>%s</div></div>'
            % (qid if see else "", head, do, li, see))

def compare(node):
    heads = [h.get_text(strip=True) for h in node.select(".compare-headings h4")]
    items = node.select(".compare-item")
    rows, icons = [], {}
    for k in range(0, len(items) - 1, 2):
        cells = []
        for it, cls in ((items[k], "phys"), (items[k + 1], "dig")):
            icon = it.select_one(".compare-icon")
            icons.setdefault(cls, icon.get_text(strip=True) if icon else "")
            body = it.find("div")
            for tg in body.select(".compare-tag"): tg.decompose()
            cells.append('<div class="cmp-cell %s">%s</div>' % (cls, clean(body)))
        rows.append('<div class="cmp-row">%s<div class="cmp-arrow">%s</div>%s</div>' % (cells[0], ARROW, cells[1]))
    head = ""
    if len(heads) == 2:
        head = '<div class="cmp-row cmp-head"><h4 class="cmp-h phys">%s %s</h4><div class="cmp-arrow"></div><h4 class="cmp-h dig">%s %s</h4></div>' % (icons.get("phys", ""), esc(heads[0]), icons.get("dig", ""), esc(heads[1]))
    return '<div class="cmp">%s%s</div>' % (head, "".join(rows))

def cards(items):
    """Karten (Berufe, Fächer, Alltag): Vorder- und Rückseite in einer Karte, Reihen zu dritt."""
    def idx(it):
        try: return int(it.get("data-index", 0))
        except ValueError: return 0
    out = []
    for it in sorted(items, key=idx):
        back = it.select_one(".career-card-back, .flip-back") or it
        front = it.select_one(".career-card-front, .flip-front")
        emo = front.select_one(".emoji, .flip-emoji") if front else None
        bg, fg = color_of((front or back).get("style"))
        h = back.find("h4") or (front.find("h4") if front else None)
        img = back.find("img")
        study = back.select_one(".career-study")
        if study: study.extract()
        if h: h.extract()
        ps = "".join(clean(x) for x in back.find_all(["p", "ul"]) if x.find_parent(["ul"]) is None)
        title = h.get_text(" ", strip=True) if h else ""
        longest = max((len(w) for w in re.split(r"[\s\-]+", title)), default=0)
        size = " xlong" if len(title) > 36 else " long" if len(title) > 20 or longest > 15 else ""   # lange Titel (DE, FR …) kleiner setzen
        out.append('<div class="card"><div class="card-h%s" style="background:%s;color:%s">%s<span>%s</span></div>%s<div class="card-b">%s%s</div></div>' % (
            size, bg, fg, emo.get_text(strip=True) if emo else "", esc(title),
            '<img class="card-img" src="%s" alt="%s"/>' % (esc(img_src(img["src"])), esc(img.get("alt", ""))) if img else "",
            ps, '<p class="study">%s</p>' % inner(study) if study else ""))
    return rows(out, 3, "card-row")

def rows(items, n, cls):
    return '<div class="rows">%s</div>' % "".join('<div class="%s n%d">%s</div>' % (cls, n, "".join(items[k:k + n]))
                                                  for k in range(0, len(items), n))

ARROW = ('<img class="arrow" alt="" src="data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'>'
         '<path d=\'M3 12h16M13 5l7 7-7 7\' fill=\'none\' stroke=\'%2315171A\' stroke-width=\'3\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/></svg>"/>')
CROSS = ('<img class="check" alt="" src="data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'>'
         '<path d=\'M6.5 6.5l11 11M17.5 6.5l-11 11\' fill=\'none\' stroke=\'%2315171A\' stroke-width=\'3.2\' stroke-linecap=\'round\'/></svg>"/>')
CHECK = ('<img class="check" alt="" src="data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'>'
         '<path d=\'M5 12.5l4.5 4.5L19 7\' fill=\'none\' stroke=\'%2315171A\' stroke-width=\'3.4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/></svg>"/>')

# ---------------------------------------------------------------- Farben und Texte der Website
_VARS = None
def css_vars():
    global _VARS
    if _VARS is None:
        css = io.open(os.path.join(ROOT, "assets", "guide.css"), encoding="utf-8").read()
        root = css[css.find(":root"):]; root = root[:root.find("}")]
        _VARS = {k: v.strip() for k, v in re.findall(r"--([a-z-]+):\s*([^;]+);", root)}
    return _VARS

def resolve_vars(s):
    v = css_vars()
    return re.sub(r"var\(--([a-z-]+)\)", lambda m: v.get(m.group(1), "#15171A"), s)

def color_of(style, default="var(--teal)"):
    """Hintergrund aus style="background:var(--x)" -> (Hex, Schriftfarbe)."""
    m = re.search(r"background:\s*(var\(--[a-z-]+\)|#[0-9A-Fa-f]{3,6})", style or "")
    bg = resolve_vars(m.group(1) if m else default)
    h = bg.lstrip("#")
    if len(h) == 3: h = "".join(c * 2 for c in h)
    try:
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
        fg = "#fff" if (0.299 * r + 0.587 * g + 0.114 * b) < 110 else "#15171A"
    except ValueError:
        fg = "#15171A"
    return bg, fg

def _js_str(lit):
    import ast
    try: return ast.literal_eval(lit)
    except Exception: return lit.strip("'\"")

def site_texts(src):
    """Texte aus window.GR4AI_TEXT der Guide-Seite (schon übersetzt)."""
    i = src.find("window.GR4AI_TEXT")
    blk = src[i:src.find("\n};", i)] if i >= 0 else ""
    T = {"quiz": [], "levels": [], "eco": {}, "cert": {}, "nn": ["Input", "Hidden", "Output"], "score": ""}
    STR = r"('(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\")"
    QRE = r"\{\s*q:\s*" + STR + r",\s*options:\s*(\[.*?\]),\s*correct:\s*(\d+)\s*\}"
    import ast
    def qlist(part): return [(_js_str(m.group(1)), ast.literal_eval(m.group(2)), int(m.group(3))) for m in re.finditer(QRE, part, re.S)]
    # Seit 02.11.2026 stehen zwei Listen in GR4AI_TEXT: "quiz" (alte 10 Fragen, Rückfall) und "quizLevels" (3 Altersstufen)
    qa = blk.find("\n  quiz: ["); ql = blk.find("\n  quizLevels: [")
    if qa >= 0: T["quiz"] = qlist(blk[qa:blk.find("\n    ],", qa)])
    if ql >= 0:
        lb = blk[ql:blk.find("\n  ],", ql)]
        for chunk in lb.split("\n    { ages: ")[1:]:
            m = re.match(r"(\[[^\]]*\]),\s*tag:\s*" + STR + r",\s*group:\s*" + STR, chunk)
            if m: T["levels"].append({"ages": ast.literal_eval(m.group(1)), "tag": _js_str(m.group(2)),
                                      "group": _js_str(m.group(3)), "questions": qlist(chunk)})
    for key in ("big", "green", "help"):
        m = re.search(key + r":\s*\{\s*name:\s*" + STR + r",\s*l:\s*" + STR + r",\s*r:\s*" + STR + r",\s*t:\s*" + STR, blk, re.S)
        if m: T["eco"][key] = [_js_str(g) for g in m.groups()]
    c = blk.find("certificate:")
    if c >= 0:
        cb = blk[c:blk.find("\n    }", c)]
        for key in ("title", "sub", "hooray", "lead", "learnedHead", "link"):
            m = re.search(r"\b" + key + r":\s*" + STR, cb)
            if m: T["cert"][key] = _js_str(m.group(1))
        m = re.search(r"learned:\s*\[(.*?)\]", cb, re.S)
        if m: T["cert"]["learned"] = [_js_str(x) for x in re.findall(STR, m.group(1))]
    m = re.search(r"nnLabels:\s*(\[.*?\])", blk)
    if m:
        import ast
        try: T["nn"] = ast.literal_eval(m.group(1))
        except Exception: pass
    m = re.search(r"scoreLine:.*?return\s*`(.*?)`", blk, re.S)
    if m: T["score"] = m.group(1)
    return T

# ---------------------------------------------------------------- weitere Bausteine
def box(title_html, body, cls="callout"):
    return '<div class="%s">%s%s</div>' % (cls, '<h4 class="box-h">%s</h4>' % title_html if title_html else "", body)

def children_html(node, part, S, skip=()):
    from bs4 import Tag
    return "".join(convert(c, part, S) for c in node.children if isinstance(c, Tag) and c not in skip)

def callout(node, part, S):
    k = node.select_one(".info-callout-kicker, .fact-banner-kicker, .mk-h, :scope > h4")
    title = inner(k) if k else ""
    if k: k.extract()
    cls = "callout"
    if "fact-banner" in (node.get("class") or []): cls += " fact"
    if node.find(string=re.compile("👨‍👩‍👧")) or "parents" in title.lower(): cls += " note"
    return box(title, children_html(node, part, S), cls)

def concept_grid(cards_, part):
    out = []
    for c in cards_:
        h = c.find(["h4", "strong"])
        bg, fg = color_of(c.get("style"), "") if c.get("style") and "background" in c.get("style") else ("", "")
        emo = c.select_one(".emoji")
        title = (emo.get_text(strip=True) + " " if emo and (not h or emo not in h.descendants) else "") + (inner(h) if h else "")
        if h: h.extract()
        if emo and emo.parent is not None: emo.extract()
        body = "".join(clean(x) if x.name in ("ul", "p", "ol") else "<p>%s</p>" % inner(x)
                       for x in c.find_all(["ul", "ol", "p", "span"], recursive=False) if x.get_text(strip=True))
        style = ' style="background:%s;color:%s"' % (bg, fg) if bg else ""
        out.append('<div class="concept"><h4 class="concept-h"%s>%s</h4><div class="concept-b">%s</div></div>' % (style, title, body))
    n = 2 if len(out) in (2, 4) else 3
    return rows(out, n, "concept-row")

def flashcards(node):
    out = []
    for c in node.select(".flashcard"):
        ic = c.select_one(".flashcard-icon"); h = c.find("h4")
        out.append('<div class="concept"><h4 class="concept-h">%s %s</h4><div class="concept-b">%s</div></div>' % (
            ic.get_text(strip=True) if ic else "", inner(h) if h else "", "".join(clean(u) for u in c.find_all(["ul", "p"]))))
    return rows(out, 3 if len(out) != 4 else 2, "concept-row")

def tryit(node, part, S):
    fb = node.select_one(".xp-fallback") or node
    h = fb.find("h4"); title = inner(h) if h else ""
    if h: h.extract()
    return box(title, children_html(fb, part, S), "callout tryit")

def hype(node, part, S):
    h = node.find("h4"); title = inner(h) if h else ""
    svg = node.find("svg")
    svg_html = ""
    if svg:
        for g in svg.select(".hype-cart"): g.decompose()
        for t in svg.select("text"):
            t["font-family"] = "InterBook"; t["font-size"] = t.get("font-size", "16"); t["font-weight"] = "700"; t["fill"] = "#15171A"
        svg_html = '<div class="hype-svg">%s</div>' % resolve_vars(str(svg)).replace("viewbox=", "viewBox=")
    ps = "".join(clean(p) for p in node.find_all("p", recursive=False) if "hype-hint" not in (p.get("class") or []))
    return box(title, svg_html + ps, "callout chart")

def nn_svg(labels):
    """Kleines neuronales Netz für die Stelle, an der der Guide eine Animation zeigt."""
    cols = [(60, 3), (200, 4), (340, 2)]
    pts = [[(x, 30 + (i + 0.5) * 160 / n) for i in range(n)] for x, n in cols]
    lines = "".join('<line x1="%d" y1="%.0f" x2="%d" y2="%.0f" stroke="#4A5159" stroke-width="1.6"/>' % (a[0], a[1], b[0], b[1])
                    for k in range(2) for a in pts[k] for b in pts[k + 1])
    fills = ["#FFE66D", "#4ECDC4", "#FF6B6B"]
    dots = "".join('<circle cx="%d" cy="%.0f" r="14" fill="%s" stroke="#15171A" stroke-width="2.5"/>' % (x, y, fills[k])
                   for k, col in enumerate(pts) for x, y in col)
    labs = "".join('<text x="%d" y="226" text-anchor="middle" font-family="InterBook" font-weight="700" font-size="17" fill="#15171A">%s</text>'
                   % (x, esc(l)) for (x, _), l in zip(cols, labels))
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">%s%s%s</svg>' % (lines, dots, labs)

def img_pair(node, T):
    out = []
    for cap in node.select(".img-cap"):
        img = cap.find("img")
        pic = ('<img class="fig-img" src="%s" alt="%s"/>' % (esc(img_src(img["src"])), esc(img.get("alt", ""))) if img
               else '<div class="fig-svg">%s</div>' % nn_svg(T["nn"]))
        c1 = cap.select_one(".img-caption"); c2 = cap.select_one(".below")
        out.append('<figure class="fig">%s<figcaption><b>%s</b> %s</figcaption></figure>' % (
            pic, inner(c1) if c1 else "", inner(c2) if c2 else ""))
    return '<div class="fig-pair">%s</div>' % "".join(out)

def flow(node):
    steps = ['<span class="flow-step">%s</span>' % inner(s) for s in node.select(".flow-step")]
    return '<div class="flow">%s</div>' % ('<span class="flow-arrow">%s</span>' % ARROW).join(steps)

def capability(node):
    h = node.find("h4"); can = "can-do" in (h.get("class") or []) if h else True
    pills = "".join('<li><span class="cap-ico%s">%s</span><span class="cap-t">%s</span></li>' % ("" if "pill-green" in (p.get("class") or []) else " no",
                    CHECK if "pill-green" in (p.get("class") or []) else CROSS, inner(p)) for p in node.select(".pill"))
    return '<div class="cap %s"><h4 class="box-h">%s</h4><ul class="cap-list">%s</ul></div>' % ("can" if can else "cannot", inner(h) if h else "", pills)

def help_kids(node):
    h = node.find("h4")
    items = []
    for c in node.select(".help-card"):
        ic = c.select_one(".help-icon"); svg = ic.find("svg") if ic else None
        bg, _ = color_of(ic.get("style") if ic else "", "var(--yellow)")
        sv = resolve_vars(str(svg)).replace("viewbox=", "viewBox=") if svg else ""
        items.append('<div class="help"><span class="help-ico" style="background:%s">%s</span><p>%s</p></div>' % (bg, sv, inner(c.find("p"))))
    return '<div class="helpbox"><h4 class="box-h">%s</h4>%s</div>' % (inner(h) if h else "", rows(items, 4, "help-row"))

def gallery_steps(node):
    out = []
    for st in node.select(".gallery-step"):
        n = st.select_one(".gallery-step-num"); p = st.find("p")
        out.append('<div class="gstep"><span class="gstep-n">%s</span><p>%s</p></div>' % (n.get_text(strip=True) if n else "", inner(p) if p else ""))
    return rows(out, len(out) or 1, "gstep-row")

def padlet(node, S):
    b = node.select_one("[data-src]"); a = node.select_one("a[href^='http']")
    url = (b.get("data-src") if b else None) or (a.get("href") if a else None)
    if not url: return ""
    return ('<div class="scan"><img class="scan-qr" src="%s" alt=""/><p><b>%s</b><br/><span class="scan-url">%s</span></p></div>'
            % (qr(url), esc(S["scan"]), esc(url.replace("https://", ""))))

def draw_frame(S):
    return '<div class="draw"><span>%s</span></div>' % esc(S["draw_here"])

def worldmap(node, part):
    img = node.find("img", class_="worldmap-svg")
    pins, cards_ = [], []
    for k, b in enumerate(node.select(".map-pin"), 1):
        m = re.search(r"left:\s*([\d.]+)%;\s*top:\s*([\d.]+)%", b.get("style", ""))
        if m: pins.append('<span class="pin" style="left:%s%%;top:%s%%">%d</span>' % (m.group(1), m.group(2), k))
        im = b.find("img"); st = b.find("strong"); tx = b.select_one(".map-popup-text")
        cards_.append('<div class="prof"><div class="prof-top"><span class="pin-n">%d</span>%s</div><p class="prof-t">%s</p><p>%s</p></div>' % (
            k, '<img class="prof-img" src="%s" alt=""/>' % esc(img_src(im["src"])) if im else "",
            inner(st) if st else "", inner(tx) if tx else ""))
    mp = '<div class="map"><img src="%s" alt=""/>%s</div>' % (esc(img_src(img["src"])), "".join(pins)) if img else ""
    return mp + rows(cards_, 3, "prof-row")

def eco(node, T):
    tags = [t.get_text(strip=True) for t in node.select(".eco-tag")]
    if not T["eco"] or len(tags) < 2: return ""
    out = []
    for key in ("big", "green", "help"):
        if key not in T["eco"]: continue
        name, l, r, t = T["eco"][key]
        out.append('<div class="eco"><h4 class="eco-h">%s</h4><div class="eco-pans"><div><span>%s</span><b>%s</b></div>'
                   '<div><span>%s</span><b>%s</b></div></div><p>%s</p></div>' % (esc(name), esc(tags[0]), esc(l), esc(tags[1]), esc(r), esc(t)))
    return '<div class="eco-box">%s</div>' % rows(out, 3, "eco-row")

def my_ai(node, S):
    h = node.select_one(".my-ai-head h4"); ic = node.select_one(".my-ai-icon")
    items = []
    for li in node.select(".my-ai-grid li"):
        e = li.select_one(".my-ai-emo"); st = li.find("strong"); sub = li.select_one(".my-ai-sub")
        items.append('<div class="myai"><span class="tick"></span><div><b>%s %s</b><br/><span>%s</span></div></div>' % (
            e.get_text(strip=True) if e else "", inner(st) if st else "", inner(sub) if sub else ""))
    return box("%s %s" % (ic.get_text(strip=True) if ic else "", inner(h) if h else ""),
               '<p class="q-do">%s</p>' % esc(S["tick_all"]) + rows(items, 3, "myai-row"), "callout myai-box")

def mistakes(node, part, S):
    h = node.select_one(".mk-h")
    items = "".join('<li><span class="mk-ico">%s</span><p>%s</p></li>' % (
        (li.select_one(".mk-ico").get_text(strip=True) if li.select_one(".mk-ico") else ""), inner(li.find("p")))
        for li in node.select(".mk-item"))
    fig = node.select_one(".muffin-fig")
    fig_html = ""
    if fig:
        im = fig.find("img"); q = fig.select_one(".muffin-q"); cr = fig.select_one(".muffin-credit")
        fig_html = '<figure class="mk-fig"><img src="%s" alt=""/><figcaption><b>%s</b> %s</figcaption></figure>' % (
            esc(img_src(im["src"])), inner(q) if q else "", '<span class="credit">%s</span>' % inner(cr) if cr else "")
    return box(inner(h) if h else "", '<div class="mk">%s<ul class="mk-list">%s</ul></div>' % (fig_html, items), "callout fact")

def principles(node, part):
    sub = node.select_one(".section-subhead")
    blobs = node.select(".principle-blob")
    return ('<h3 class="sub">%s</h3>' % inner(sub) if sub else "") + concept_grid(blobs, part)

def gang_cards(node):
    out = []
    for c in node.select(".gang-card"):
        im = c.find("img"); tag = c.select_one(".gang-tag"); bg, fg = color_of(tag.get("style") if tag else "", "var(--jet)")
        ps = c.find_all("p")
        say = c.select_one(".gang-say")
        info = "".join("<p>%s</p>" % inner(p) for p in ps if p is not say)
        out.append('<div class="mate"><img class="mate-img" src="%s" alt=""/><span class="mate-tag" style="background:%s;color:%s">%s</span>%s%s</div>' % (
            esc(img_src(im["src"])) if im else "", bg, fg, inner(tag) if tag else "", info,
            '<p class="mate-say">%s</p>' % inner(say) if say else ""))
    return rows(out, 4, "mate-row")

DROP = {"career-hint", "flip-hint", "quiz-hint", "hype-hint", "keep-scrolling", "carousel-dots", "carousel-arrow",
        "my-ai-result", "my-ai-steps", "my-ai-share", "eco-hint", "padlet-gate", "padlet-note", "padlet-fallback",
        "pr-badge", "cn-endnext", "ch-callback", "fq-pic"}

KNOWN = (".quiz-block, .explain-card, .quiz-card, .compare-grid, .career-stack, .career-grid, .flip-grid, .concept-grid, "
         ".flashcard-grid, .xp, .hype-box, .neural-box, .img-pair, .flow-diagram, .capability-group, .help-kids, .gallery-steps, "
         ".padlet-embed, .worldmap-wrap, .eco-scale, .my-ai, .fact-banner, .info-callout, .principle-stack, .future-carousel, "
         ".gang-grid, .thanks-team, .thanks-list, .thanks-dedication, .sources-adults")

def convert(node, part, S, T=None):
    from bs4 import Tag
    T = T or CURRENT.get("T")
    if not isinstance(node, Tag): return ""
    cls = set(node.get("class") or [])
    if node.name in ("script", "style", "button", "canvas", "input"): return ""
    if cls & DROP: return ""
    if "quiz-block" in cls: return quiz(node, part, S)
    if cls & {"explain-card", "quiz-card"}: return speech(node, part)
    if "compare-grid" in cls: return compare(node)
    if cls & {"career-stack", "career-grid"}: return cards(node.select(".career-card"))
    if "flip-grid" in cls: return cards(node.select(".flip-card"))
    if "concept-grid" in cls: return concept_grid(node.select(".concept-card"), part)
    if "future-carousel" in cls: return concept_grid(node.select(".concept-card"), part)
    if "flashcard-grid" in cls: return flashcards(node)
    if "xp" in cls: return tryit(node, part, S)
    if "hype-box" in cls: return hype(node, part, S)
    if "mistakes" in cls: return mistakes(node, part, S)
    if cls & {"fact-banner", "info-callout", "neural-box"}: return callout(node, part, S)
    if "img-pair" in cls: return img_pair(node, T)
    if "flow-diagram" in cls: return flow(node)
    if "capability-group" in cls: return capability(node)
    if "help-kids" in cls: return help_kids(node)
    if "gallery-steps" in cls: return gallery_steps(node)
    if "padlet-embed" in cls: return padlet(node, S)
    if "worldmap-wrap" in cls: return worldmap(node, part)
    if "eco-scale" in cls: return eco(node, T)
    if "my-ai" in cls: return my_ai(node, S)
    if "principle-stack" in cls: return principles(node, part)
    if "gang-grid" in cls: return gang_cards(node)
    if "thanks-team" in cls:                          # Danke: das Team (01.11.2026), gedruckt nur die Zeichnungen
        out = []
        for li in node.select(".tt-cards > li"):
            im = li.select_one(".tm-draw img"); n = li.select_one(".tt-n"); r = li.select_one(".tt-name small")
            out.append('<div class="mate"><img class="mate-img" src="%s" alt=""/><span class="mate-tag" style="background:var(--gold);color:var(--ink)">%s</span><p>%s</p></div>' % (
                esc(img_src(im["src"])) if im else "", inner(n) if n else "", inner(r) if r else ""))
        h = node.select_one(".tt-body h4")
        return ('<h3 class="sub">%s</h3>' % inner(h) if h else "") + rows(out, 5, "mate-row")
    if "thanks-list" in cls: return '<ul class="thanks-list">%s</ul>' % "".join("<li>%s</li>" % inner(li) for li in node.find_all("li"))
    if "thanks-dedication" in cls:
        k = node.select_one(".dedication-kicker"); t = node.select_one(".dedication-text")
        return '<div class="dedication"><p class="ded-k">%s</p><p class="ded-t">%s</p></div>' % (inner(k) if k else "", inner(t) if t else "")
    if "sources-adults" in cls:
        sm = node.find("summary"); title = inner(sm) if sm else ""
        if sm: sm.extract()
        return box(title, clean(node).replace("<details", "<div").replace("</details>", "</div>"), "callout sources")
    if "section-subhead" in cls or "farewell-h" in cls: return '<h3 class="sub">%s</h3>' % inner(node)
    if node.name == "figure":
        im = node.find("img"); fc = node.find("figcaption")
        if im: return '<figure class="fig solo"><img class="fig-img" src="%s" alt=""/>%s</figure>' % (
            esc(img_src(im["src"])), "<figcaption>%s</figcaption>" % inner(fc) if fc and fc.get_text(strip=True) else "")
        return ""
    if node.select_one(KNOWN):                       # Hülle um bekannte Bausteine: hineinschauen
        return "".join(convert(c, part, S, T) for c in node.children)
    if node.name in ("p", "ul", "ol", "h4", "h3", "dl") or not cls:
        return clean(node)
    UNHANDLED.update("%s.%s" % (node.name, c) for c in cls)
    return clean(node)

# ---------------------------------------------------------------- Notizen am Kapitelende
FILL = {}        # Kapitel-ID -> Höhe (mm) des Notizkastens; im ersten Durchgang gemessen
MEASURING = [False]

def chapter_end(sid, S, draw=False):
    if draw:   # Galerie: Malfeld füllt den Rest der Seite, sonst eine ganze Seite
        if MEASURING[0]: return '<div class="end-mark" id="end-%s"></div>' % sid
        return ('<div class="end-mark" id="end-%s"></div><div class="draw" style="height:%.1fmm"><span>%s</span></div>'
                % (sid, FILL.get(sid) or 225, esc(S["draw_here"])))
    h = FILL.get(sid)
    box_ = ('<div class="notes" style="height:%.1fmm"><p class="notes-h">%s %s</p></div>' % (h, emojify("✏️"), esc(S["notes"]))) if h else ""
    return box_ + '<div class="end-mark" id="end-%s"></div>' % sid

def measure_fill(doc):
    """Freier Platz unter dem Ende jedes Kapitels auf seiner letzten Seite (mm)."""
    PX = 25.4 / 96
    free = {}
    for page in doc.pages:
        pb = page._page_box
        y1 = pb.content_box_y() + pb.height
        for root in pb.children:
            if type(root).__name__ == "MarginBox": continue
            for b, _ in walk(root):
                el = getattr(b, "element", None)
                if el is not None and hasattr(el, "get") and (el.get("id") or "").startswith("end-"):
                    free[el.get("id")[4:]] = (y1 - b.position_y) * PX
    return free

# ---------------------------------------------------------------- Abschnitte
def band(num_html, kicker, title, url, S):
    q = ('<a class="ch-qr" href="%s"><img src="%s" alt=""/><span>%s</span></a>' % (esc(url), qr(url), esc(S["play_online"]))) if url else ""
    k = '<p class="ch-kicker">%s</p>' % esc(kicker) if kicker else ""
    return ('<header class="ch-band"><div class="ch-num">%s</div><div class="ch-titles">%s<h2>%s</h2></div>%s</header>'
            % (num_html, k, esc(title), q))

def section(sec, lang, S, T, online=True):
    """Kapitel oder Sonderabschnitt (Galerie, Schlussprüfung, Dank …) mit farbigem Band."""
    numel = sec.select_one(".chapter-num")
    numtxt = numel.get_text(strip=True) if numel else ""
    is_ch = numtxt.isdigit()
    n = int(numtxt) if is_ch else 0
    part = part_of(n) if is_ch else 0
    head = numel.parent if numel else None
    title_el = head.find(["h3", "h2"]) if head else None
    title = title_el.get_text(" ", strip=True) if title_el else ""
    paras = "".join(clean(p) for p in head.find_all("p", recursive=False)) if head else ""
    figimg = sec.select_one(".chapter-img img")
    fig = '<img class="intro-img" src="%s" alt=""/>' % esc(img_src(figimg["src"])) if figimg else ""
    CURRENT.update(id=sec["id"], n=n, part=part, T=T, title=title, emo=numtxt if not is_ch else "")
    if head: head.extract()
    for x in sec.select(".chapter-img"): x.extract()
    body = "".join(convert(c, part, S, T) for w in sec.find_all(class_="wrap", recursive=False) for c in w.children)
    url = page_url(lang, sec["id"]) if online else None
    cls = "chapter part-%d" % part if is_ch else "chapter special"
    return f'''
<section class="{cls}" id="{sec["id"]}">
  {band(esc(numtxt) if is_ch else numtxt, ("%s %d" % (S["chapter"], n)) if is_ch else "", title, url, S)}
  <div class="ch-intro">{fig}{paras}</div>
  {body}
  {chapter_end(sec["id"], S) if is_ch else chapter_end(sec["id"], S, draw=True) if sec["id"] == "guide-gallery" else ""}
</section>''', (sec["id"], "%02d" % n if is_ch else "emo:" + (numtxt or "⭐"), title, part)

def gang_section(sec, S, T):
    kick = sec.select_one(".kicker"); h2 = sec.find("h2")
    title = kick.get_text(" ", strip=True) if kick else "Meet the gang"
    grid = sec.select_one(".gang-grid")
    return f'''
<section class="chapter special gang" id="{sec["id"]}">
  {band("👋", "", title, None, S)}
  <div class="ch-intro"><p>{inner(h2) if h2 else ""}</p></div>
  {gang_cards(grid) if grid else ""}
</section>''', (sec["id"], "emo:👋", title, 0)

def farewell_section(sec, S):
    im = sec.find("img"); bub = sec.select_one(".quiz-bubble")
    src = "assets/gang-group-square-1200.jpg" if os.path.exists(os.path.join(ROOT, "assets/gang-group-square-1200.jpg")) else (im["src"] if im else "")
    return f'''
<section class="farewell" id="{sec["id"]}">
  <div class="sh fw-pic"><div class="sh-in"><img src="{esc(img_src(src))}" alt=""/></div></div>
  <div class="fw-quote">{inner(bub) if bub else ""}</div>
</section>''', None

def final_quiz_section(sec, lang, S, T):
    numel = sec.select_one(".chapter-num"); head = numel.parent
    title = head.find(["h3", "h2"]).get_text(" ", strip=True)
    paras = "".join(clean(p) for p in head.find_all("p", recursive=False))
    CURRENT.update(id=sec["id"], n=0, part=0, title=title, emo="🏆")
    items = []
    # Stufen (02.11.2026): jede Stufe mit eigener Überschrift und eigener Nummerierung 1–10; ohne Stufen die alte Liste
    levels = T.get("levels") or [{"group": "", "questions": T["quiz"]}]
    first_qid = None
    for li_, lv in enumerate(levels, 1):
        head = S["fq_level"].replace("{g}", lv["group"]) if lv["group"] else ""
        # jede Stufe ab der zweiten beginnt auf einer neuen Seite (zum Ausdrucken nur der eigenen Stufe);
        # die Überschrift hängt mit der ersten Frage zusammen, damit sie nie allein unten auf einer Seite steht
        h_html = '<h4 class="fq-lv">%s</h4>' % esc(head) if head else ""
        for k, (q, opts, correct) in enumerate(lv["questions"], 1):
            qid = "q-final-%d-%d" % (li_, k)
            first_qid = first_qid or qid
            ANSWERS.append((qid, sec["id"], 0, 0, "%d. %s" % (k, esc(q)), esc(opts[correct]) if correct < len(opts) else "", "", "lv:" + head))
            fq = '<div class="fq" id="%s"><p class="fq-q"><span class="fq-n">%d</span>%s</p><ul class="q-opts">%s</ul></div>' % (
                qid, k, esc(q), "".join('<li><span class="tick"></span><span>%s</span></li>' % esc(o) for o in opts))
            if k == 1 and h_html: fq = '<div class="fq-lvhead%s">%s%s</div>' % (" fq-newpage" if li_ > 1 else "", h_html, fq)
            items.append(fq)
    total = len(levels[0]["questions"])
    score = T["score"].replace("${score}", '<span class="blank"></span>').replace("${total}", str(total)) if T["score"] else ""
    url = page_url(lang, sec["id"])
    return f'''
<section class="chapter special finalq" id="{sec["id"]}">
  {band("🏆", "", title, url, S)}
  <div class="ch-intro">{paras}{('<p class="fq-pick">%s</p>' % esc(S["fq_pick"])) if T.get("levels") else ""}<p class="q-do">{emojify("✏️")} {esc(S["tick"])}</p></div>
  <div class="fq-list">{"".join(items)}</div>
  <div class="sh fq-score"><div class="sh-in"><p>{score}</p>
    <p class="fq-see"><a href="#a-{first_qid}">{esc(S["answer_on"])}</a> · <a href="#certificate">{esc(S["cert_toc"])}</a></p></div></div>
</section>''', (sec["id"], "emo:🏆", title, 0)

def goodbye_section(sec, S):
    h = sec.select_one(".farewell-h"); grid = sec.select_one(".gang-grid")
    title = h.get_text(" ", strip=True) if h else ""
    return f'''
<section class="chapter special goodbye" id="{sec["id"]}">
  {band("👋", "", title, None, S)}
  {gang_cards(grid) if grid else ""}
</section>''', (sec["id"], "emo:👋", title, 0)

def glossary(sec, S):
    intro = sec.select_one(".chapter-intro")
    title = intro.find(["h3", "h2"]).get_text(" ", strip=True)
    paras = "".join(clean(p) for p in intro.find_all("p"))
    entries = []
    from bs4 import BeautifulSoup
    for e in sec.select(".glossary-entry"):
        dd = BeautifulSoup(clean(e.find("dd")), "html.parser").find("dd")
        entries.append('<div class="ge" id="%s"><dt>%s</dt><dd>%s</dd></div>' % (e["id"], inner(e.find("dt")), inner(dd)))
    return f'''
<section class="chapter glossary" id="{sec["id"]}">
  {band("📖", "", title, None, S)}
  <div class="ch-intro">{paras}</div>
  <dl class="gloss">{"".join(entries)}</dl>
</section>''', (sec["id"], "emo:📖", title, 0)

def answer_key(S, titles):
    out, last, last_lv = [], None, None
    for qid, cid, n, part, q, right, expl, label in ANSWERS:
        if cid != last:
            chip = '<span class="toc-n p%d">%02d</span>' % (part, n) if n else '<span class="toc-n p0">%s</span>' % emojify(titles.get(cid, ("", "⭐"))[1])
            out.append('<h3 class="ak-ch">%s %s</h3>' % (chip, esc(titles.get(cid, ("", ""))[0])))
            last = cid
        if label.startswith("lv:") and label[3:] and label != last_lv:
            out.append('<h4 class="ak-lv">%s</h4>' % esc(label[3:])); last_lv = label
        out.append('<div class="ak" id="a-%s"><p class="ak-q">%s <a class="ak-back" href="#%s">%s</a></p>'
                   '<p class="ak-a"><span class="ak-tick">%s</span> <b>%s</b></p>%s</div>'
                   % (qid, q, qid, esc(S["page"]), CHECK, right, '<p class="ak-x">%s</p>' % expl if expl else ""))
    return f'''
<section class="chapter special answers" id="answers">
  {band("🔑", "", S["answers"], None, S)}
  <div class="ch-intro"><p>{esc(S["answers_intro"])}</p></div>
  <div class="ak-list">{"".join(out)}</div>
</section>'''

def imprint(S, lang):
    import datetime
    today = datetime.date.today().isoformat()
    return '<div class="imprint"><p>%s</p><p>%s</p></div>' % (
        esc(S["imprint"].replace("{date}", today).replace("{url}", page_url(lang, "top").split("#")[0])), esc(S["credits"]))

GANG = ["anish", "bembe", "fleur", "katerina", "ling", "nallah", "nicola", "rebecca", "robert", "ronan", "tilly"]
STAR = ('<img class="star" alt="" src="data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'>'
        '<path d=\'M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z\' fill=\'none\' stroke=\'%2315171A\''
        ' stroke-width=\'1.3\' stroke-linejoin=\'round\'/></svg>"/>')

def certificate(S, T=None):
    """Urkunde zum Ausmalen: letzte Seite, Papierfassung der Medaille am Ende der Schlussprüfung."""
    faces = "".join('<img class="cert-face" src="%s" alt=""/>' % img_src("assets/gang-%s.jpg" % g)
                    for g in GANG if os.path.exists(os.path.join(ROOT, "assets", "gang-%s.jpg" % g)))
    stars = "".join('<span class="st st%d">%s</span>' % (k, STAR) for k in range(1, 7))
    # Der Name des Buches bricht nie um (Jan, 31.10.)
    title = esc(S["cert_title"]).replace("Get Ready For AI", '<span class="nobr">Get Ready For AI</span>')
    return f'''
<section class="cert" id="certificate">
  <div class="cert-frame">
    {stars}
    <img class="cert-cloud" src="{img_src('assets/ai-cloud.png')}" alt=""/>
    <p class="cert-kicker">{esc(S["cert_kicker"])}</p>
    <h2 class="cert-title">{title}</h2>
    <p class="cert-text">{esc(S["cert_text"])}</p>
    <div class="cert-line"><span>{esc(S["cert_name"])}</span></div>
    <div class="cert-row"><div class="cert-line age"><span>{esc(S["cert_age"])}</span></div><div class="cert-line short"><span>{esc(S["cert_date"])}</span></div></div>
    <div class="cert-faces">{faces}</div>
    <p class="cert-foot">{esc(S["cert_foot"])}</p>
  </div>
</section>'''

def cover(soup, S):
    hero = soup.select_one(".guide-hero")
    title = hero.find("h1").get_text(" ", strip=True)
    a, sep, b = title.partition(" For ")
    t_html = "<span>%s</span><span>For %s</span>" % (esc(a), esc(b)) if sep else esc(title)
    lede = hero.select_one(".cv-lede")
    # Autorinnen und Autoren (Team, 31.10.): Namen brechen nie in sich um
    authors = " · ".join('<span class="nobr">%s</span>' % esc(n.strip()) for n in S["authors"].split("·"))
    return f'''
<section class="cover">
  <div class="cv-bg"></div>
  <div class="cv-top"><span class="cv-brand">GR4AI</span><span class="cv-age">{esc(S["age"])}</span></div>
  <h1 class="cv-title">{t_html}</h1>
  <p class="cv-sub">{esc(S["cover_sub"])}</p>
  <div class="sh cv-pic"><div class="sh-in"><img src="{img_src('assets/gang-group-wide.jpg')}" alt=""/></div></div>
  <p class="cv-lede">{inner(lede) if lede else ""}</p>
  <div class="cv-foot"><div class="cv-credit"><p class="cv-authors">{authors}</p><p class="cv-free">{esc(S["cover_foot"])}</p></div><img class="cv-cloud" src="{img_src('assets/ai-cloud.png')}" alt=""/></div>
</section>'''

def contents(items, S):
    li = []
    for sid, num, title, part in items:
        n = '<span class="toc-n p%s">%s</span>' % (part, esc(num)) if not str(num).startswith("emo:") else '<span class="toc-n p0">%s</span>' % emojify(num[4:])
        li.append('<li><a href="#%s">%s<span class="toc-t">%s</span></a></li>' % (sid, n, esc(title)))
    return f'''
<section class="toc">
  <h2 class="toc-h">{esc(S["contents"])}</h2>
  <ol>{"".join(li)}</ol>
</section>'''

# ---------------------------------------------------------------- Seiten-CSS je Format
def page_css(size):
    W, H = SIZES[size]
    dx, dy = (W - BOX_W) / 2, (H - BOX_H) / 2
    mt, mb, ms = M_TOP + dy, M_BOTTOM + dy, M_SIDE + dx
    return f'''
@page {{ size: {W}mm {H}mm; margin: {mt:.2f}mm {ms:.2f}mm {mb:.2f}mm;
  @top-center {{ content: string(chap, first-except); vertical-align: bottom; padding-bottom: 5mm;
    font: 600 8.5pt "InterBook", sans-serif; color: #4A5159; }}
  @bottom-center {{ content: counter(page); vertical-align: top; padding-top: 6mm;
    font: 900 10pt Fraunces, serif; color: #15171A; }}
}}
@page cover {{ @top-center {{ content: none }} @bottom-center {{ content: none }} }}
.cv-bg {{ left: -{ms:.2f}mm; top: -{mt:.2f}mm; width: {W}mm; height: {H}mm; }}
.cover {{ height: {BOX_H - M_TOP - M_BOTTOM:.2f}mm; }}
.ch-band {{ margin: -{mt:.2f}mm -{ms:.2f}mm 8mm; padding: {mt + 12:.2f}mm {ms:.2f}mm 9mm; }}
'''

# ---------------------------------------------------------------- Buch zusammensetzen
def book_html(lang, size, S):
    from bs4 import BeautifulSoup
    src = io.open(os.path.join(ROOT, LANGS[lang]), encoding="utf-8").read()
    soup = BeautifulSoup(src, "html.parser")
    T = site_texts(src)
    for el in soup.select("[data-print]"): el.string = el["data-print"]   # Text, der nur im Druck anders lautet (01.11.2026)
    parts, toc = [], []
    ANSWERS.clear(); CURRENT.clear()
    order = [s["id"] for s in soup.select("main section[id]")]
    want = PROTO if MODE == "prototype" else order
    for sid in want:
        sec = soup.find("section", id=sid)
        if sec is None: print("  fehlt im Guide:", sid); continue
        if sid == "meet-the-gang": html_, entry = gang_section(sec, S, T)
        elif sid == "guide-glossary": html_, entry = glossary(sec, S)
        elif sid == "guide-farewell": html_, entry = farewell_section(sec, S)
        elif sid == "guide-final-quiz": html_, entry = final_quiz_section(sec, lang, S, T)
        elif sid == "guide-goodbye": html_, entry = goodbye_section(sec, S)
        elif sid == "guide-thanks": continue                      # kommt nach den Lösungen
        elif sec.select_one(".chapter-num") is None: print("  ohne Druckfassung:", sid); continue
        else: html_, entry = section(sec, lang, S, T, online=sid != "guide-thanks")
        parts.append(html_)
        if entry: toc.append(entry)
    if ANSWERS:
        titles = {t[0]: (t[2], t[1][4:] if str(t[1]).startswith("emo:") else "") for t in toc}
        parts.append(answer_key(S, titles))
        toc.append(("answers", "emo:🔑", S["answers"], 0))
    th = soup.find("section", id="guide-thanks")
    if th is not None and MODE != "prototype":
        html_, entry = section(th, lang, S, T, online=False)
        parts.append(html_.replace("</section>", imprint(S, lang) + "</section>"))
        toc.append(entry)
    parts.append(certificate(S, T))
    toc.append(("certificate", "emo:🏅", S["cert_toc"], 0))
    body = cover(soup, S) + contents(toc, S) + "".join(parts)
    body = emojify_html(body)
    # Tiefgestellte Ziffern (CO₂) fehlen in Fraunces: als <sub> setzen
    body = re.sub("[\u2080-\u2089]", lambda m: "<sub>%d</sub>" % (ord(m.group()) - 0x2080), body)
    title = soup.find("h1").get_text(" ", strip=True)
    return f'''<!doctype html><html lang="{lang}"><head><meta charset="utf-8"/>
<title>{esc(title)}</title><meta name="author" content="GR4AI"/>
<link rel="stylesheet" href="assets/fonts/fonts.css"/>
<link rel="stylesheet" href="print/book.css"/>
<style>{page_css(size)}</style></head>
<body>{body}</body></html>'''

# ---------------------------------------------------------------- Prüfungen
def walk(box, skip=False):
    el = getattr(box, "element", None)
    cls = (el.get("class") or "") if el is not None and hasattr(el, "get") else ""
    skip = skip or any(k in cls for k in ("ch-band", "sh-in", "cv-bg", "cv-age", "end-mark"))
    yield box, skip
    for c in getattr(box, "children", None) or []:
        yield from walk(c, skip)

def inspect(doc):
    from weasyprint.formatting_structure.boxes import ReplacedBox
    PX = 25.4 / 96
    overflow, lowres = [], []
    for pi, page in enumerate(doc.pages, 1):
        pb = page._page_box
        x0, y0 = pb.content_box_x(), pb.content_box_y()
        x1, y1 = x0 + pb.width, y0 + pb.height
        for b, skip in (x for root in pb.children if type(root).__name__ != "MarginBox" for x in walk(root)):
            if skip: continue
            if not hasattr(b, "border_box_x"): continue
            bx, by = b.border_box_x(), b.border_box_y()
            bw, bh = b.border_width(), b.border_height()
            tol = 2.5 / PX
            if bw and (bx < x0 - tol or bx + bw > x1 + tol or by + bh > y1 + tol):
                el = getattr(b, "element", None)
                overflow.append("S.%d <%s class=%s> %.1f mm" % (pi, getattr(b, "element_tag", "?"),
                                (el.get("class") if el is not None else ""), max(x0 - bx, bx + bw - x1, by + bh - y1) * PX))
            if isinstance(b, ReplacedBox) and type(b.replacement).__name__ == "RasterImage" and b.width:
                iw, ih, _ = b.replacement.get_intrinsic_size(1, 16)
                if not iw: continue
                scale = max(b.width / iw, (b.height or 0) / (ih or 1))
                ppi = 96 / scale
                if ppi < 200:
                    lowres.append("S.%d %s: %d ppi (%.0f x %.0f mm)" % (pi, os.path.basename(b.element.get("src", "?")),
                                  ppi, b.width * PX, b.height * PX))
    return overflow, sorted(set(lowres)), text_overflow(doc)

def text_overflow(doc):
    """Inhalt, der rechts über den Kasten hinausragt, in dem er steht (z. B. lange Wörter in Kartentiteln)."""
    PX = 25.4 / 96
    tol = 0.6 / PX
    out = []
    def text_of(box):
        t = getattr(box, "text", None)
        if t: return t
        return " ".join(text_of(c) for c in (getattr(box, "children", None) or []))[:60]
    def visit(box, skip, pi):
        el = getattr(box, "element", None)
        cls = (el.get("class") or "") if el is not None and hasattr(el, "get") else ""
        skip = skip or any(k in cls for k in ("ch-band", "cv-bg", "cv-age", "end-mark", "pin"))
        kids = getattr(box, "children", None) or []
        if not skip and hasattr(box, "content_box_x") and kids:
            right = box.content_box_x() + box.width
            for c in kids:
                if getattr(c, "style", None) is not None and c.style["position"] in ("absolute", "fixed"): continue
                if not hasattr(c, "border_box_x"): continue
                end = c.border_box_x() + c.border_width()
                ccls = (c.element.get("class") or "") if getattr(c, "element", None) is not None and hasattr(c.element, "get") else ""
                if any(k in ccls for k in ("sh-in", "ch-band", "cv-bg", "cv-age", "end-mark")): continue
                if end > right + tol:
                    out.append("S.%d: „%s“ ragt %.1f mm hinaus" % (pi, re.sub(r"\s+", " ", text_of(c)).strip()[:40], (end - right) * PX))
        for c in kids: visit(c, skip, pi)
    for pi, page in enumerate(doc.pages, 1):
        for root in page._page_box.children:
            if type(root).__name__ != "MarginBox": visit(root, False, pi)
    return sorted(set(out))

def page_texts(pdf):
    r = subprocess.run(["pdftotext", "-enc", "UTF-8", pdf, "-"], capture_output=True, text=True)
    # Wörter je Seite, ohne Reihenfolge: Karten in einer Reihe kann pdftotext je Format anders auslesen
    return [" ".join(sorted(p.split())) for p in r.stdout.split("\f")][:-1] if r.returncode == 0 else None

def fonts_ok(pdf):
    r = subprocess.run(["pdffonts", pdf], capture_output=True, text=True)
    if r.returncode: return None
    names = [l.split()[0] for l in r.stdout.splitlines()[2:] if l.strip()]
    bad = [n for n in names if not re.search(r"Fraunces|Inter|Literata", n)]
    return bad

def contact_sheet(pdfs, out_png):
    """Alle Seiten beider Formate nebeneinander, zum Ansehen."""
    from PIL import Image
    tmp = tempfile.mkdtemp(); cols = []
    for k, pdf in enumerate(pdfs):
        subprocess.run(["pdftoppm", "-r", "40", "-png", pdf, os.path.join(tmp, "f%d" % k)], check=True)
        cols.append(sorted(glob.glob(os.path.join(tmp, "f%d-*.png" % k))))
    ims = [[Image.open(p).convert("RGB") for p in c] for c in cols]
    n = max(len(c) for c in ims); gap = 16
    W = sum(max(i.width for i in c) for c in ims) + gap * (len(ims) + 1)
    rowh = [max(c[r].height for c in ims if r < len(c)) for r in range(n)]
    sheet = Image.new("RGB", (W, sum(rowh) + gap * (n + 1)), (200, 204, 208))
    y = gap
    for r in range(n):
        x = gap
        for c in ims:
            cw = max(i.width for i in c)
            if r < len(c): sheet.paste(c[r], (x, y + (rowh[r] - c[r].height) // 2))
            x += cw + gap
        y += rowh[r] + gap
    sheet.save(out_png)

# ---------------------------------------------------------------- Bauen
def inputs_hash(lang):
    """Inhalt (nicht Datum) aller Quellen. In Seiten zählen die ?v=-Versionsnummern nicht mit,
    sonst würde jeder Deploy-Bau (der sie auffrischt) alle Bücher neu setzen."""
    h = hashlib.sha1()
    files = [os.path.abspath(__file__), os.path.join(ROOT, LANGS[lang]), os.path.join(PRINT, "book.css"),
             os.path.join(PRINT, "strings.json"), os.path.join(ROOT, "assets", "fonts", "fonts.css")] + sorted(glob.glob(os.path.join(PRINT, "fonts", "*")))
    src = io.open(os.path.join(ROOT, LANGS[lang]), encoding="utf-8").read()
    for m in sorted(set(re.findall(r'src="(assets/[^"]+)"', src))):
        files.append(os.path.join(ROOT, img_src(m)))
    files += sorted(glob.glob(os.path.join(PRINT, "images", "*")))
    for f in files:
        if not os.path.exists(f): continue
        data = open(f, "rb").read()
        if f.endswith(".html"): data = re.sub(rb"\?v=[0-9A-Za-z]+", b"", data)
        h.update(os.path.relpath(f, ROOT).encode()); h.update(hashlib.sha1(data).digest())
    h.update(MODE.encode())
    return h.hexdigest()

def out_name(lang, size):
    stem = "gr4ai-book-%s-%s" % (lang, size)
    return os.path.join(OUT, ("prototype-" if MODE == "prototype" else "") + stem + ".pdf")

def build_lang(lang, S, force=False):
    import weasyprint
    os.makedirs(BUILD, exist_ok=True)
    stamp = os.path.join(BUILD, "%s.hash" % lang)
    hsh = inputs_hash(lang)
    if not force and os.path.exists(stamp) and io.open(stamp).read() == hsh \
       and all(os.path.exists(out_name(lang, s)) for s in SIZES):
        print("Buch %s: unverändert" % lang.upper()); return None
    report = {"lang": lang, "mode": MODE, "formats": {}}
    pdfs, texts = [], {}
    # Durchgang 1: messen, wie viel Platz am Ende jedes Kapitels frei bleibt (gleich in beiden Formaten)
    FILL.clear(); MEASURING[0] = True
    first = weasyprint.HTML(string=book_html(lang, "a4", S), base_url=ROOT + "/").render()
    MEASURING[0] = False
    for sid, mm in measure_fill(first).items():
        if mm >= 55: FILL[sid] = round(mm - 6 - 4, 1)          # 6 mm Abstand darüber, 4 mm Luft
    n_first = len(first.pages) + (0 if "guide-gallery" in FILL else 1)   # Galerie ohne Platz: Malfeld bekommt eine eigene Seite
    for _ in range(2):   # Kontrolle: passt jeder Kasten? Sonst den Kasten kürzen und noch einmal setzen
        chk = weasyprint.HTML(string=book_html(lang, "a4", S), base_url=ROOT + "/").render()
        short = {k: v for k, v in measure_fill(chk).items() if k in FILL and v < 0.5}
        if not short: break
        for k, v in short.items(): FILL[k] = round(FILL[k] + v - 3, 1)
    for size in SIZES:
        UNHANDLED.clear()
        src = book_html(lang, size, S)
        io.open(os.path.join(BUILD, "book-%s-%s.html" % (lang, size)), "w", encoding="utf-8").write(src)
        doc = weasyprint.HTML(string=src, base_url=ROOT + "/").render()
        overflow, lowres, textovf = inspect(doc)
        pdf = out_name(lang, size)
        try:
            doc.write_pdf(pdf, pdf_variant="pdf/ua-1", dpi=300, optimize_images=True)
        except Exception as e:
            print("  ohne PDF/UA-Kennzeichnung:", e)
            doc.write_pdf(pdf, dpi=300, optimize_images=True)
        pdfs.append(pdf); texts[size] = page_texts(pdf)
        report["formats"][size] = {"pages": len(doc.pages), "mb": round(os.path.getsize(pdf) / 1e6, 1),
                                   "overflow": overflow, "text_overflow": textovf, "low_res_images": lowres, "fallback_fonts": fonts_ok(pdf)}
    report["unhandled_blocks"] = sorted(UNHANDLED)
    report["notes_boxes"] = FILL.copy()
    if report["formats"]["a4"]["pages"] != n_first:
        print("  ACHTUNG: Notizkästen haben die Seitenzahl verändert (%d -> %d)" % (n_first, report["formats"]["a4"]["pages"]))
    a, b = texts.get("a4"), texts.get("letter")
    report["same_pages"] = bool(a and b and a == b)
    if a and b and a != b:
        report["differs_on_pages"] = [i + 1 for i in range(max(len(a), len(b))) if i >= len(a) or i >= len(b) or a[i] != b[i]]
    try: contact_sheet(pdfs, os.path.join(BUILD, "contact-%s.png" % lang))
    except Exception as e: print("  Vorschau übersprungen:", e)
    io.open(os.path.join(BUILD, "report-%s.json" % lang), "w", encoding="utf-8").write(json.dumps(report, ensure_ascii=False, indent=1))
    io.open(stamp, "w").write(hsh)
    f = report["formats"]
    print("Buch %s: %s Seiten (A4) / %s (Letter), %s MB / %s MB, gleiche Seiten: %s" % (
        lang.upper(), f["a4"]["pages"], f["letter"]["pages"], f["a4"]["mb"], f["letter"]["mb"], "ja" if report["same_pages"] else "NEIN"))
    for size in SIZES:
        for k in ("overflow", "text_overflow", "low_res_images", "fallback_fonts"):
            for x in f[size][k] or []: print("  %s %s: %s" % (size, k, x))
    if UNHANDLED: print("  noch ohne Druckfassung:", ", ".join(sorted(UNHANDLED)))
    return report

def build_all(langs=None, force=False):
    ensure_deps()
    strings = json.load(io.open(os.path.join(PRINT, "strings.json"), encoding="utf-8"))
    for lang in langs or LANGS:
        if lang not in strings:
            print("Buch %s: übersprungen (keine Texte in print/strings.json)" % lang.upper()); continue
        S = dict(strings["en"]); S.update(strings[lang])
        build_lang(lang, S, force)

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", action="append")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    build_all(a.lang, a.force)
