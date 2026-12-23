#!/bin/bash
# Refaz o filme do zero (cerca de 1 hora e meia em 4 nucleos). Quadro pronto nao e refeito: pode parar e chamar de novo.
# PY: python com numpy, scipy, opencv, OpenEXR, soundfile, pedalboard, fonttools, pillow. BPY: python com bpy 5.3.
cd "$(dirname "$0")"; set -e
export PY=${PY:-python3} PYTHONPATH=../hs-cortes-filme; BPY=${BPY:-python3}      # cyc.py, tools.py e lib.py vem do filme da HS Cortes
[ -f anim.npz ] || $PY onda.py                  # queda de cada domino e camera
[ -f art/cartaz1.png ] || $PY arte.py           # etiquetas e cartaz impressos nas pecas
for i in 0 1; do $BPY cena.py "list(range($i,328,2))" 1080 1920 6 k1 2 & done; wait
CARTAZ=art/cartaz0.png $BPY cena.py "[327]" 1080 1920 6 kz 4      # final com o cursor apagado
[ -f trilha.wav ] || $PY trilha.py
./fecha.sh
