# -*- coding: utf-8 -*-
"""Rohaufnahmen für die Stimme der KI-Wolke (Google Cloud Text-to-Speech, Chirp 3 HD).

Liest aus den 6 Guide-Seiten, was die Wolke sagt (ihre Vorstellung und die Antworten auf die Kapitelfragen), und lässt
Google daraus Audio machen. Den Roboter-Effekt („Futuristische KI“, Variante C) setzt Claude danach.

Aufruf im Terminal (im Ordner gr4ai-redesign):
    python3 tools/wolke_stimme.py --probe           # holt den Schlüssel aus dem Schlüsselbund (sonst unsichtbare Eingabe), macht eine Testzeile
    python3 tools/wolke_stimme.py                   # dann alles; nur neue oder geänderte Texte werden (neu) aufgenommen

Ergebnis: Claude outputs/wolke-roh/<sprache>/<kapitel>.wav und wolke-roh/texte.json
Kosten: rund 10.000 Zeichen insgesamt, weit unter dem Freikontingent von 1 Mio. Zeichen im Monat.
Nur Python-Standardbibliothek, keine Installation nötig."""
import base64, getpass, hashlib, html, io, json, os, re, subprocess, sys, urllib.request, urllib.error, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'Claude outputs', 'wolke-roh')
PAGES = {'en': ('index.html', 'en-GB'), 'de': ('guide-de.html', 'de-DE'), 'fr': ('guide-fr.html', 'fr-FR'),
         'es': ('guide-es.html', 'es-ES'), 'pt': ('guide-pt.html', 'pt-BR'), 'el': ('guide-el.html', 'el-GR'),
         'it': ('guide-it.html', 'it-IT'), 'pl': ('guide-pl.html', 'pl-PL')}
KEYCHAIN = 'gr4ai-tts'   # Name des Eintrags im Schlüsselbund. Anlegen (einmalig, fragt verdeckt nach dem Schlüssel):
                         #   security add-generic-password -a "$USER" -s gr4ai-tts -w
VOICE = 'Puck'   # dieselbe Chirp-3-HD-Stimme in allen Sprachen, damit die Wolke überall gleich klingt


def lines(page):
    """(kapitel, text) für jede Antwort-Sprechblase der Wolke."""
    s = io.open(os.path.join(ROOT, page), encoding='utf-8').read()
    out = []
    for m in re.finditer(r'<div class="quiz-answer-bubble"[^>]*>\s*<strong>[^<]*</strong>\s*<p>(.*?)</p>', s, re.S):
        sec = s.rfind('<section', 0, m.start()); cid = re.search(r'id="([^"]+)"', s[sec:sec + 300])
        text = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', m.group(1)))).strip()
        out.append((cid.group(1) if cid else 'x%d' % len(out), text))
    def plain(x): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()
    m = re.search(r'<div class="cloud-intro-bubble">(.*?)</div>', s, re.S)   # die Wolke stellt sich vor
    if m:
        out.insert(0, ('intro', plain(m.group(1))))
    for cid, fn in READALONG.items():   # Kästen, die die Wolke Punkt für Punkt vorliest
        parts = fn(s)
        if parts:
            out.append((cid, ' '.join(parts)))
    return out


def _plain(x): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()


def mistakes_parts(s):
    """Kapitel 4, Kasten „Auch KI macht Fehler!“: [Überschrift, „Titel. Text“ je Punkt] (Jan, 31.10.2026)."""
    m = re.search(r'<div class="fact-banner mistakes"[^>]*>(.*?)<figure', s, re.S)
    if not m:
        return []
    h = re.search(r'<h4[^>]*>(.*?)</h4>', m.group(1), re.S)
    parts = [re.sub(r'^\W+', '', _plain(h.group(1)))] if h else []
    for it in re.finditer(r'<strong class="mk-t">(.*?)</strong>(.*?)</p>', m.group(1), re.S):
        parts.append(_plain(it.group(1)).rstrip('.') + '. ' + _plain(it.group(2)))
    return parts


STEP = {'en': 'Step', 'de': 'Schritt', 'fr': 'Étape', 'es': 'Paso', 'pt': 'Passo', 'el': 'Βήμα', 'it': 'Passo', 'pl': 'Krok'}


def learn_parts(s):
    """Kapitel 2, Kasten „So lernt KI“: [Überschrift, „Schritt 1: Daten sammeln.“, …] (Jan, 31.10.2026)."""
    m = re.search(r'<h4><span class="emoji">📈</span>([^<]*)</h4>\s*<ol>(.*?)</ol>', s, re.S)
    if not m:
        return []
    lang = (re.search(r'<html[^>]*\blang="([a-z]{2})', s) or re.search('(en)', 'en')).group(1)
    parts = [_plain(m.group(1))]
    for i, li in enumerate(re.findall(r'<li[^>]*>(.*?)</li>', m.group(2), re.S), 1):
        t = re.sub(r'^\W+', '', _plain(li)).rstrip(' .!\u00a0')
        parts.append('%s %d: %s.' % (STEP.get(lang, 'Step'), i, t))
    return parts


def kinds_parts(s):
    """Kapitel 3, „3 Arten, wie KI lernt“: [Überschrift, je Karte „Titel. Punkt. Punkt. Beispiel: …“] (Jan, 31.10.2026)."""
    a = s.find('id="ch3"'); b = s.find('<section', a + 10)
    m = re.search(r'<h4 class="section-subhead">([^<]*)</h4>\s*<div class="concept-grid[^"]*">(.*?)<div class="neural-box"', s[a:b], re.S)
    if not m:
        return []
    parts = [_plain(m.group(1)).rstrip(': \u00a0') + '.']
    for card in re.split(r'<div class="concept-card', m.group(2))[1:]:
        h = re.search(r'<h4>(.*?)</h4>', card, re.S)
        bits = [re.sub(r'^\W+', '', _plain(h.group(1))).rstrip('.') + '.'] if h else []
        bits += [_plain(li) for li in re.findall(r'<li[^>]*>(.*?)</li>', card, re.S)]
        parts.append(' '.join(bits))
    return parts


def _section(s, ch):
    a = s.find('id="%s"' % ch)
    if a < 0:
        return ''
    b = s.find('<section', a + 10)
    return s[a:b if b > 0 else len(s)]


def _sentence(t):
    t = t.strip()
    return t if not t or t[-1] in '.!?…;' else t + '.'


def kidshelp_parts(s):
    """Kapitel 5, „So kann KI Kindern helfen:“: [Überschrift, je Kärtchen ein Satz] (31.10.2026).
    (Die Listen „Was kann KI?“ sind dort ein Sortierspiel; vorlesen würde die Lösung verraten.)"""
    sec = _section(s, 'ch5')
    m = re.search(r'<h4 class="help-kids-head">(.*?)</h4>(.*?)<div class="quiz-block', sec, re.S)
    if not m:
        return []
    return [_plain(m.group(1))] + [_sentence(_plain(x)) for x in re.findall(r'<div class="help-card">.*?<p>(.*?)</p>', m.group(2), re.S)]


def _cards(ch):
    def f(s):
        """Kapitel 10, die sechs Karten: [je Karte „Titel. Punkt. Punkt.“], ohne Überschrift (31.10.2026)."""
        sec = _section(s, ch); a = sec.find('<div class="concept-grid')
        if a < 0:
            return []
        out = []
        for m in re.finditer(r'<div class="concept-card"[^>]*>\s*<h4>(.*?)</h4>\s*<ul>(.*?)</ul>', sec[a:], re.S):
            bits = [_sentence(re.sub(r'^\W+', '', _plain(m.group(1))))] + [_sentence(_plain(li)) for li in re.findall(r'<li[^>]*>(.*?)</li>', m.group(2), re.S)]
            out.append(' '.join(bits))
            if len(out) == 6:
                break
        return out
    return f


def _block(s, ch, start, nth=0):
    """Das ganze Element ab `start` (z. B. '<div class="fact-banner"') im Kapitel `ch`, mit allen inneren <div>."""
    src = _section(s, ch) if ch else s
    i = -1
    for _ in range(nth + 1):
        i = src.find(start, i + 1)
        if i < 0:
            return ''
    depth = 0
    for m in re.finditer(r'<(/?)div\b', src[i:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return src[i:i + m.end() + 5]
    return ''


TICK = {'en': 'tick', 'de': 'Häkchen', 'fr': 'coche', 'es': 'marca', 'pt': 'visto', 'el': 'τικ', 'it': 'spunta', 'pl': 'ptaszek'}


def _say(x, lang='en'):
    """Wie _plain, dazu: Emojis raus, ✓ als Wort (die Stimme läse sonst „Häkchen-Symbol“ oder nichts)."""
    t = _plain(x).replace('✓', TICK.get(lang, 'tick'))
    t = re.sub('[\u2190-\u21FF\u2300-\u23FF\u2600-\u27BF\U0001F000-\U0001FAFF\uFE0F\u200d]', '', t)
    return re.sub(r'\s+', ' ', t).strip()


def _lang(s):
    m = re.search(r'<html[^>]*\blang="([a-z]{2})', s)
    return m.group(1) if m else 'en'


def _paras(ch, start, nth=0):
    """Kasten mit Überschrift (Kicker-Absatz oder h4) und Absätzen: [Überschrift, Absatz, Absatz …]."""
    def f(s):
        b, lg = _block(s, ch, start, nth), _lang(s)
        if not b:
            return []
        h = re.search(r'<p class="[a-z-]*kicker">(.*?)</p>|<h4[^>]*>(.*?)</h4>', b, re.S)
        if not h:
            return []
        inner = b[b.index('>') + 1:]
        inner = re.sub(r'<div class="(img-pair|flow-diagram)".*', '', inner, flags=re.S)   # Bilder/Ablauf: eigene Funktionen
        paras = [_sentence(_say(x, lg)) for x in re.findall(r'<p(?: class="(?!(?:[a-z-]*kicker|img-caption|fact-src))[^"]*")?>(.*?)</p>', inner, re.S)]
        return [_say(h.group(1) or h.group(2), lg)] + [x for x in paras if x]
    return f


def how_parts(s):
    """Startseite, „So funktioniert dieser Guide“: [Überschrift + Untertitel, 3 Schritte, 4 Tipps] (31.10.2026)."""
    b, lg = _block(s, None, '<div class="how-chapter"'), _lang(s)
    if not b:
        return []
    k = re.search(r'<p class="how-chapter-kicker">(.*?)</p>', b, re.S); u = re.search(r'<p class="how-chapter-sub">(.*?)</p>', b, re.S)
    head = _sentence(_say(k.group(1), lg)) + ' ' + _say(u.group(1), lg) if k and u else ''
    steps = [_sentence(_say(x, lg)) for x in re.findall(r'<div class="gallery-step">.*?<p>(.*?)</p>', b, re.S)]
    tips = [_sentence(_say(x, lg)) for x in re.findall(r'<li><span class="how-ico"[^>]*>.*?</span><span>(.*?)</span></li>', b, re.S)]
    cert = [_sentence(_say(x, lg)) for x in re.findall(r'<div class="how-cert">.*?<p>(.*?)</p>', b, re.S)]   # Zertifikat (01.11.2026)
    return [head] + steps + cert + tips if head else []


def neural_parts(s):
    """Kapitel 3, „Neuronale Netze“: [Überschrift, Absatz, je Bild „Bildunterschrift. Text darunter“]."""
    b, lg = _block(s, 'ch3', '<div class="neural-box"'), _lang(s)
    base = _paras('ch3', '<div class="neural-box"')(s)
    if not base:
        return []
    caps = [_sentence(_say(c, lg)) + ' ' + _sentence(_say(d, lg)) for c, d in
            re.findall(r'<p class="img-caption">(.*?)</p>.*?<p class="below">(.*?)</p>', b, re.S)]
    return base[:2] + caps


def talk_parts(s):
    """Kapitel 4, „Wie wir mit Computern reden“: [Überschrift, 4 Stationen, Erklärung]."""
    b, lg = _block(s, 'ch4', '<div class="neural-box"'), _lang(s)
    h = re.search(r'<h4[^>]*>(.*?)</h4>', b, re.S)
    if not h:
        return []
    steps = [_sentence(_say(x, lg)) for x in re.findall(r'<span class="flow-label">(.*?)</span></span>', b, re.S)]
    cap = re.search(r'<p class="flow-caption">(.*?)</p>', b, re.S)
    return [_say(h.group(1), lg).rstrip(':') + ':'] + steps + ([_sentence(_say(cap.group(1), lg))] if cap else [])


def steps6_parts(s):
    """Kapitel 3, die 6 Lernschritte mit Erklärung: [je Karte „Titel. Erklärung.“], ohne Überschrift."""
    b, lg = _block(s, 'ch3', '<div class="concept-grid">'), _lang(s)
    out = []
    for m in re.finditer(r'<h4>(.*?)</h4>\s*<ul>(.*?)</ul>', b, re.S):
        out.append(' '.join([_sentence(_say(m.group(1), lg))] + [_sentence(_say(li, lg)) for li in re.findall(r'<li[^>]*>(.*?)</li>', m.group(2), re.S)]))
    return out


# Kästen, die die Wolke vorliest, während sie neben dem gerade gelesenen Punkt sitzt (guide.js Teil 32, READ).
# Sie werden in Teilen aufgenommen, damit genau bekannt ist, wann welcher Punkt beginnt.
READALONG = {'mistakes': mistakes_parts, 'learn': learn_parts, 'kinds': kinds_parts,
             'kidshelp': kidshelp_parts, 'risks': _cards('ch10'),
             'how': how_parts, 'whatis': _paras('ch2', '<div class="info-callout"'), 'fact2': _paras('ch2', '<div class="fact-banner"'),
             'steps6': steps6_parts, 'neural': neural_parts, 'talk': talk_parts, 'fact7': _paras('ch7', '<div class="fact-banner"'),
             'safe11': _paras('ch11', '<div class="fact-banner"'), 'oops15': _paras('ch15', '<div class="fact-banner"')}
# Nicht vorlesen: Kap. 5 „Was kann KI?“ (Sortierspiel) und Kap. 9 (Rubbel-Karten), das würde die Lösung verraten.


def speak(key, lang_code, text):
    body = json.dumps({'input': {'text': text}, 'voice': {'languageCode': lang_code, 'name': '%s-Chirp3-HD-%s' % (lang_code, VOICE)},
                       'audioConfig': {'audioEncoding': 'LINEAR16', 'sampleRateHertz': 24000}}).encode('utf-8')
    req = urllib.request.Request('https://texttospeech.googleapis.com/v1/text:synthesize', data=body,
                                 headers={'Content-Type': 'application/json', 'X-Goog-Api-Key': key})
    with urllib.request.urlopen(req, timeout=60) as r:
        return base64.b64decode(json.loads(r.read().decode('utf-8'))['audioContent'])



# Ihr Name: Die Wolke sagt „GR4AI“ und „Get Ready 4 AI“ in jeder Sprache englisch (Jan, 31.10.2026). Dafür steht der Name
# für die Stimme der jeweiligen Sprache in Lautschrift; so bleibt es EINE Stimme (Jan wählte das nach Hörproben, Variante B).
# Das zitierte „for“ bleibt stehen, die Stimmen lesen es englisch.
EN_BITS = re.compile(r'Get Ready 4 AI|GR4AI')
SAY = {
    'en': {'GR4AI': 'G R 4 A I', 'Get Ready 4 AI': 'Get Ready 4 A I'},
    'de': {'GR4AI': 'Dschi Ar For Äi Ai', 'Get Ready 4 AI': 'Gett Reddi for Äi Ai'},
    'fr': {'GR4AI': 'Dji Ar For Eille Aïe', 'Get Ready 4 AI': 'Guette Rédi for Eille Aïe'},
    'es': {'GR4AI': 'Yi Ar For Ei Ai', 'Get Ready 4 AI': 'Guet Redi for Ei Ai'},
    'pt': {'GR4AI': 'Dji Ar For Ei Ai', 'Get Ready 4 AI': 'Guét Rédi for Ei Ai'},
    'el': {'GR4AI': 'Τζι Αρ Φορ Έι Άι', 'Get Ready 4 AI': 'Γκετ Ρέντι φορ Έι Άι'},
    'it': {'GR4AI': 'Gi Ar For Ei Ai', 'Get Ready 4 AI': 'Ghet Redi for Ei Ai'},
    'pl': {'GR4AI': 'Dżi Ar For Ej Aj', 'Get Ready 4 AI': 'Get Redi for Ej Aj'},
}


def segments(lang, text):
    """[(False, Text, wie die Stimme ihn liest)]: der Name in Lautschrift der Sprache."""
    rep = SAY.get(lang, SAY['en'])
    return [(False, EN_BITS.sub(lambda m: rep[m.group(0)], text))]


def say(key, code, lang, text):
    """Eine Aufnahme in der Stimme der Sprache, mit dem Namen in Lautschrift."""
    return speak(key, code, segments(lang, text)[0][1])


def speech_id(lang, text):
    return hashlib.sha1(json.dumps(segments(lang, text), ensure_ascii=False).encode('utf-8')).hexdigest()[:10]


def join_parts(wavs, gap=0.45):
    """Mehrere WAV-Aufnahmen hintereinander, mit kurzer Pause dazwischen. Gibt (wav, Startsekunden ab Teil 2) zurück."""
    frames, rate, width, marks, pos = [], 24000, 2, [], 0
    for i, b in enumerate(wavs):
        w = wave.open(io.BytesIO(b)); rate, width = w.getframerate(), w.getsampwidth()
        if i:
            frames.append(b'\x00' * int(rate * gap) * width); pos += int(rate * gap)
            marks.append(round(pos / float(rate), 3))
        d = w.readframes(w.getnframes()); frames.append(d); pos += len(d) // width
    out = io.BytesIO(); o = wave.open(out, 'wb'); o.setnchannels(1); o.setsampwidth(width); o.setframerate(rate)
    o.writeframes(b''.join(frames)); o.close()
    return out.getvalue(), marks


def get_key():
    """Google-Schlüssel: zuerst aus dem Mac-Schlüsselbund (Eintrag „gr4ai-tts“), sonst unsichtbare Eingabe."""
    # Google-API-Schlüssel beginnen mit „AIza“ und haben 39 Zeichen. Nur das herausziehen: beim Einfügen geraten
    # sonst leicht Steuerzeichen oder Leerzeichen mit hinein („API key not valid“).
    def clean(x):
        m = re.search(r'AIza[0-9A-Za-z_\-]{35}', x or '')
        return m.group(0) if m else ''
    key = ''
    try:
        r = subprocess.run(['security', 'find-generic-password', '-s', KEYCHAIN, '-w'], capture_output=True, text=True, timeout=30)
        key = clean(r.stdout)
    except Exception:
        pass
    if key:
        print('Schlüssel aus dem Schlüsselbund geholt.')
    else:
        key = clean(getpass.getpass('Schlüssel einfügen (Cmd + V) und Enter drücken. Man sieht dabei nichts, das ist Absicht: '))
    if not key:
        sys.exit('Das sah nicht wie ein Google-Schlüssel aus (er beginnt mit „AIza“). Bitte in der Google-Konsole erneut auf „Show key“ und das Kopier-Symbol klicken, dann nochmal starten.')
    print('Schlüssel erkannt (' + key[:4] + '…' + key[-2:] + ').')
    return key


def main():
    key = get_key()
    probe = '--probe' in sys.argv
    texts = {}
    try:   # was beim letzten Mal aufgenommen wurde: geänderte Texte werden neu aufgenommen, gleiche übersprungen
        before = json.load(io.open(os.path.join(OUT, 'texte.json'), encoding='utf-8'))
    except Exception:
        before = {}
    for lang, (page, code) in PAGES.items():
        os.makedirs(os.path.join(OUT, lang), exist_ok=True)
        for cid, text in lines(page):
            texts.setdefault(lang, {})[cid] = text
            dest = os.path.join(OUT, lang, cid + '.wav')
            side = os.path.join(OUT, lang, cid + '.marks.json')
            multi = cid in READALONG   # in Teilen aufnehmen: dann ist genau bekannt, wann welcher Punkt beginnt
            sid = speech_id(lang, text); texts.setdefault('_speech', {}).setdefault(lang, {})[cid] = sid
            if (os.path.exists(dest) and not probe and before.get(lang, {}).get(cid) == text and (not multi or os.path.exists(side))
                    and before.get('_speech', {}).get(lang, {}).get(cid, sid if not EN_BITS.search(text) else None) == sid):
                continue
            try:
                if multi:
                    parts = READALONG[cid](io.open(os.path.join(ROOT, page), encoding='utf-8').read())
                    audio, marks = join_parts([say(key, code, lang, p) for p in parts])
                    json.dump(marks, io.open(side, 'w', encoding='utf-8'))
                else:
                    audio = say(key, code, lang, text)
            except urllib.error.HTTPError as e:
                sys.exit('Google meldet Fehler %s bei %s/%s: %s' % (e.code, lang, cid, e.read().decode('utf-8', 'replace')[:300]))
            io.open(dest, 'wb').write(audio)
            print('ok', lang, cid, len(text), 'Zeichen')
            if probe:
                print('Test geklappt: ' + dest); return
    json.dump(texts, io.open(os.path.join(OUT, 'texte.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('Fertig. Sag Claude Bescheid.')


if __name__ == '__main__':
    main()
