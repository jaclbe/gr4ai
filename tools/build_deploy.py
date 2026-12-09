#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Baut den Ordner deploy/ (und gr4ai-deploy.zip) aus dem Projektordner.

    python3 tools/build_deploy.py

deploy/ wird nie von Hand bearbeitet: Änderungen immer im Projektordner machen,
dann dieses Skript laufen lassen und deploy/ (oder die Zip) bei Netlify hochladen.

Was es tut:
1. Versionsnummer (?v=…) aller gemeinsamen Dateien (assets/*.css|js mit ?v=) in allen Seiten
   auffrischen, damit Browser nach einer Änderung die neue Fassung laden.
2. Alles, was online gehört, nach deploy/ kopieren (nur Geändertes):
   alle .html-Seiten im Hauptordner, _redirects, _headers, favicon.ico, assets/, data/.
   Nicht dabei: README, Doku, archive/, docs/, tools/, Claude outputs/, .git usw.
3. Dateien in deploy/, die es im Projektordner nicht mehr gibt, entfernen.
4. gr4ai-deploy.zip neu packen.
Vorher: Stimme der KI-Wolke aus den Aufnahmen bauen (tools/wolke_mp3.py), veraltete Texte melden,
und das Buch (PDF) neu bauen, wenn sich der Guide geändert hat (tools/build_pdf.py, Ausgabe in book/).
"""
import hashlib, io, os, re, shutil, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "deploy")
ZIP = os.path.join(ROOT, "gr4ai-deploy.zip")
TOP_FILES = ["_redirects", "_headers", "favicon.ico"]
TOP_DIRS = ["assets", "data"]
SKIP = {".DS_Store", "Thumbs.db"}
# iCloud-Konfliktkopien („teachers 2.html“, „game 2.js“) nie mit hochladen (09.12.2026)
ICLOUD_COPY = re.compile(r" \d+(\.[^./]+)?$")

def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f: h.update(f.read())
    return h.hexdigest()

def bump_versions():
    changed = []
    # alle gemeinsamen Dateien, die eine Seite mit ?v= einbindet (Guide, Über-, Lehrer-, Folien-, Kartenseiten)
    found = set()
    for name in os.listdir(ROOT):
        if name.endswith(".html") and not ICLOUD_COPY.search(name):
            found.update(re.findall(r'assets/([\w./-]+\.(?:css|js))\?v=', io.open(os.path.join(ROOT, name), encoding="utf-8").read()))
    for asset in sorted(found):
        path = os.path.join(ROOT, "assets", asset)
        if not os.path.exists(path): continue
        v = md5(path)[:8]
        pat = re.compile(r'(assets/%s\?v=)[0-9a-zA-Z]+' % re.escape(asset))
        for name in os.listdir(ROOT):
            if not name.endswith(".html") or ICLOUD_COPY.search(name): continue
            p = os.path.join(ROOT, name)
            s = io.open(p, encoding="utf-8").read()
            new = pat.sub(r"\g<1>" + v, s)
            if new != s:
                io.open(p, "w", encoding="utf-8").write(new); changed.append(name)
    return sorted(set(changed))

def wanted():
    files = []
    for name in sorted(os.listdir(ROOT)):
        p = os.path.join(ROOT, name)
        if ICLOUD_COPY.search(name): continue
        if os.path.isfile(p) and (name.endswith(".html") or name in TOP_FILES):
            files.append(name)
    for d in TOP_DIRS:
        for base, dirs, names in os.walk(os.path.join(ROOT, d)):
            dirs[:] = [x for x in dirs if not x.startswith(".")]
            for n in names:
                if n in SKIP or n.startswith(".") or ICLOUD_COPY.search(n): continue
                files.append(os.path.relpath(os.path.join(base, n), ROOT))
    # Buch (PDF): nur die fertigen Bücher, ohne Prototyp und Zwischendateien (book/build/)
    book = os.path.join(ROOT, "book")
    if os.path.isdir(book):
        for n in sorted(os.listdir(book)):
            if re.match(r"gr4ai-book-[a-z]{2}-(a4|letter)\.pdf$", n): files.append("book/" + n)
    return files

def check_css_urls():
    """Bildpfade in CSS-Dateien gelten relativ zur CSS-Datei. Fehlende Dateien melden."""
    bad = []
    for base, dirs, names in os.walk(os.path.join(ROOT, "assets")):
        for n in names:
            if not n.endswith(".css") or ICLOUD_COPY.search(n): continue
            p = os.path.join(base, n); s = io.open(p, encoding="utf-8").read()
            for u in re.findall(r'url\(\s*["\']?([^"\')]+)["\']?\s*\)', s):
                if u.startswith(("data:", "http:", "https:", "#", "/")): continue
                target = os.path.normpath(os.path.join(base, u.split("?")[0].split("#")[0]))
                if not os.path.exists(target): bad.append("%s: %s" % (os.path.relpath(p, ROOT), u))
    return bad

def main():
    bad = check_css_urls()
    if bad:
        print("ABGEBROCHEN: Bildpfade in CSS zeigen ins Leere (Pfade gelten relativ zur CSS-Datei):")
        for b in bad: print("  ", b)
        sys.exit(1)
    try:   # Stimme der KI-Wolke: MP3s mit Effekt aus den Aufnahmen, veraltete Texte melden (tools/wolke_mp3.py)
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import wolke_mp3; wolke_mp3.build()
    except Exception as e:
        print("Wolkenstimme übersprungen:", e)
    try:   # Buch (PDF, A4 und Letter) aus den Guide-Seiten: baut nur neu, was sich seit dem letzten Bau geändert hat (tools/build_pdf.py)
        import build_pdf; build_pdf.build_all()
    except Exception as e:
        print("Buch (PDF) übersprungen:", e)
    bumped = bump_versions()
    files = wanted(); copied = 0
    for rel in files:
        src, dst = os.path.join(ROOT, rel), os.path.join(OUT, rel)
        if os.path.exists(dst) and md5(src) == md5(dst): continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst); copied += 1
    keep = set(files); removed, stuck = [], []
    for base, dirs, names in os.walk(OUT):
        for n in names:
            rel = os.path.relpath(os.path.join(base, n), OUT)
            if rel not in keep:
                try: os.remove(os.path.join(base, n)); removed.append(rel)
                except OSError: stuck.append(rel)
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for rel in files: z.write(os.path.join(OUT, rel), rel)
    print("Versionsnummer aufgefrischt in:", ", ".join(bumped) or "keine Änderung")
    print("deploy/: %d Dateien, %d neu oder geändert, %d entfernt" % (len(files), copied, len(removed)))
    for r in removed: print("  entfernt:", r)
    for r in stuck: print("  KONNTE NICHT ENTFERNEN (bitte von Hand löschen):", r)
    print("gr4ai-deploy.zip: %.1f MB" % (os.path.getsize(ZIP) / 1e6))
    print("Fertig. Jetzt den Ordner deploy/ (oder die Zip) bei Netlify auf 'Deploys' ziehen.")

if __name__ == "__main__":
    main()
