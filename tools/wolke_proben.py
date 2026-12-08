# -*- coding: utf-8 -*-
"""Hörproben für die Aussprache von „GR4AI“ in der deutschen Vorstellung der Wolke (Jan, 31.10.2026).
Legt WAVs in  Claude outputs/wolke-proben/  ab; Claude macht daraus MP3s mit dem Wolken-Effekt zum Vergleichen.
  A  wie bisher: die englischen Stücke von der englischen Stimme, eingesetzt (klingt nach zwei Stimmen)
  B  nur die deutsche Stimme, Name in Lautschrift „Dschi Ar For Äi Ai“
  C  nur die deutsche Stimme, Name in Lautschrift „Dschie Ahr Fohr Ej Ai“
  D  nur die deutsche Stimme, Name so geschrieben wie auf der Seite (GR4AI)"""
import io, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wolke_stimme as w

OUT = os.path.join(w.ROOT, 'Claude outputs', 'wolke-proben')
VARIANTS = {
    'B': {'GR4AI': 'Dschi Ar For Äi Ai', 'Get Ready 4 AI': 'Gett Reddi for Äi Ai'},
    'C': {'GR4AI': 'Dschie Ahr Fohr Ej Ai', 'Get Ready 4 AI': 'Gätt Reddi Fohr Ej Ai'},
    'D': {},
}

def main():
    key = w.get_key()
    os.makedirs(OUT, exist_ok=True)
    text = dict(w.lines('guide-de.html'))['intro']
    src = os.path.join(w.OUT, 'de', 'intro.wav')
    if os.path.exists(src):
        shutil.copy(src, os.path.join(OUT, 'de-A.wav'))
    for v, rep in VARIANTS.items():
        t = text
        for a, b in rep.items():
            t = t.replace(a, b)
        io.open(os.path.join(OUT, 'de-%s.wav' % v), 'wb').write(w.speak(key, 'de-DE', t))
        print('ok', v, t[:70])
    print('Fertig. Sag Claude Bescheid.')

if __name__ == '__main__':
    main()
