#!/bin/bash
# Doppelklick genügt: nimmt neue oder geänderte Texte der KI-Wolke auf (Schlüssel kommt aus dem Mac-Schlüsselbund).
cd "$(dirname "$0")/.." || exit 1
python3 tools/wolke_stimme.py
echo
echo "Dieses Fenster kann jetzt geschlossen werden."
