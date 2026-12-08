#!/bin/bash
cd "$(dirname "$0")/.." || exit 1
python3 tools/wolke_proben.py
echo
echo "Dieses Fenster kann jetzt geschlossen werden."
