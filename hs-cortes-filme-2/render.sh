#!/bin/bash
# Refaz o filme do zero (cerca de 1 hora em 4 nucleos). Quadro pronto nao e refeito: pode parar e chamar de novo.
# PY: python com numpy, scipy, opencv, OpenEXR, soundfile, pedalboard, fonttools, scikit-image. BPY: python com bpy 5.3.
cd "$(dirname "$0")"; set -e
export PY=${PY:-python3} PYTHONPATH=../hs-cortes-filme; BPY=${BPY:-python3}      # comum.py, letras.py, tipo.py e a maquina vem do primeiro filme
[ -f libfio.so ] || g++ -std=c++17 -O3 -march=native -ffast-math -shared -fPIC -pthread fio.cpp -o libfio.so
[ -f libgera.so ] || g++ -std=c++17 -O3 -march=native -ffast-math -shared -fPIC -pthread gera.cpp -o libgera.so
[ -f cabeca.npz ] || $PY cabeca.py .11          # escultura da cabeca
[ -f maquina.npz ] || $BPY pecas.py             # maquina de corte
for i in 0 1; do $PY cena2.py "list(range($i,433,2))" 1080 1920 16 k 2 & done; wait      # do 432 em diante a imagem e a mesma
[ -f trilha.wav ] || $PY trilha.py
./fecha.sh
