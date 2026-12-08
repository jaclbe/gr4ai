# -*- coding: utf-8 -*-
"""Macht aus den Rohaufnahmen der Wolke (Claude outputs/wolke-roh) die MP3s für die Seite, mit Effekt C
„Futuristische KI“ (Jan, 31.10.2026), und schreibt assets/audio/cloud.json (welche Antworten eine Stimme haben).

Läuft automatisch bei jedem  python3 tools/build_deploy.py  mit (braucht ffmpeg; fehlt es, bleibt alles wie es ist).
Allein:  python3 tools/wolke_mp3.py

Schutz vor falschem Ton: Hat sich der Text einer Antwort seit der Aufnahme geändert, bekommt sie KEINEN Abspielknopf,
bis sie neu aufgenommen ist (python3 tools/wolke_stimme.py nimmt nur Neues oder Geändertes auf)."""
import hashlib, io, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from wolke_stimme import PAGES, lines, READALONG   # dieselbe Textquelle wie beim Aufnehmen

RAW = os.path.join(ROOT, 'Claude outputs', 'wolke-roh')
OUT = os.path.join(ROOT, 'assets', 'audio')
EFFECT = ('asetrate=24000*1.12,aresample=24000,atempo=0.95,'
          'chorus=0.6:0.9:40|60:0.4|0.32:0.25|0.4:2|1.3,flanger=delay=2:depth=3:speed=0.4,'
          'aecho=0.8:0.5:60:0.2,loudnorm=I=-16:TP=-1.5')


def h(t): return hashlib.sha1(t.encode('utf-8')).hexdigest()[:10]


def _dur(ff, path):
    r = subprocess.run([ff, '-i', path, '-f', 'null', '-'], capture_output=True, text=True)
    m = re.findall(r'time=(\d+):(\d+):([\d.]+)', r.stderr)
    return (int(m[-1][0]) * 3600 + int(m[-1][1]) * 60 + float(m[-1][2])) if m else 0.0


def marks(ff, wav, mp3, parts):
    """Sekunden in der MP3, ab denen die Wolke den 2., 3., … Teil vorliest (für die Wolke, die beim Vorlesen
    neben dem gerade gelesenen Punkt sitzt). Schätzung nach Zeichenzahl, dann auf die nächste Sprechpause gezogen."""
    if len(parts) < 2:
        return []
    side = wav[:-4] + '.marks.json'   # in Teilen aufgenommen (wolke_stimme.py): genaue Startzeiten
    if os.path.exists(side):
        wd, md = _dur(ff, wav), _dur(ff, mp3)
        try:
            return [round(max(0.0, t - 0.05) * md / wd, 2) for t in json.load(io.open(side, encoding='utf-8'))] if wd and md else []
        except Exception:
            pass
    r = subprocess.run([ff, '-i', wav, '-af', 'silencedetect=n=-38dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True)
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r.stderr)]   # hier beginnt wieder Sprache
    wd, md = _dur(ff, wav), _dur(ff, mp3)
    if not wd or not md:
        return []
    total = float(sum(len(p) for p in parts)); acc = 0; out = []
    for p in parts[:-1]:
        acc += len(p)
        est = wd * acc / total
        near = [e for e in ends if abs(e - est) < 1.6]
        t = min(near, key=lambda e: abs(e - est)) if near else est
        out.append(round(max(0.0, t - 0.1) * md / wd, 2))
    return out


def build(quiet=False):
    say = (lambda *a: None) if quiet else print
    try:
        recorded = json.load(io.open(os.path.join(RAW, 'texte.json'), encoding='utf-8'))
    except Exception:
        say('Wolkenstimme: noch keine Aufnahmen (Claude outputs/wolke-roh/texte.json fehlt).'); return
    ff = shutil.which('ffmpeg')
    man_path = os.path.join(OUT, 'cloud.json')
    try: old = json.load(io.open(man_path, encoding='utf-8'))
    except Exception: old = {}
    man, stale, made = {}, [], 0
    for lang, (page, _) in PAGES.items():
        os.makedirs(os.path.join(OUT, lang), exist_ok=True)
        for cid, text in lines(page):
            wav = os.path.join(RAW, lang, cid + '.wav'); mp3 = os.path.join(OUT, lang, 'cloud-%s.mp3' % cid)
            if recorded.get(lang, {}).get(cid) != text or not os.path.exists(wav):
                stale.append('%s/%s' % (lang, cid)); continue
            key = h(text)
            if not (os.path.exists(mp3) and old.get(lang, {}).get(cid) == key and os.path.getmtime(mp3) >= os.path.getmtime(wav)):
                if not ff:
                    say('Wolkenstimme: ffmpeg fehlt, %s/%s bleibt ohne neue MP3.' % (lang, cid))
                    if not os.path.exists(mp3): continue
                else:
                    subprocess.run([ff, '-v', 'error', '-y', '-i', wav, '-af', EFFECT, '-ar', '44100', '-ac', '1', '-b:a', '64k', mp3], check=True)
                    made += 1
            man.setdefault(lang, {})[cid] = key
            if cid in READALONG and ff:   # Zeitmarken: welcher Punkt wird gerade vorgelesen
                mk = marks(ff, wav, mp3, READALONG[cid](io.open(os.path.join(ROOT, page), encoding='utf-8').read()))
                if mk:
                    man.setdefault('_marks', {}).setdefault(lang, {})[cid] = mk
    io.open(man_path, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, separators=(',', ':')))
    n = sum(len(v) for k, v in man.items() if k != '_marks')
    say('Wolkenstimme: %d Antworten mit Stimme, %d neu erzeugt.' % (n, made))
    if stale:
        say('Wolkenstimme: Text geändert oder noch nicht aufgenommen, darum ohne Abspielknopf: ' + ', '.join(stale))
        say('  Neu aufnehmen im Terminal:  python3 tools/wolke_stimme.py')


if __name__ == '__main__':
    build()
