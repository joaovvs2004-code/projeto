#!/bin/bash
# Refaz o filme do zero (horas em 4 nucleos). Quadro pronto nao e refeito: pode parar e chamar de novo.
# PY: python com numpy, scipy, opencv, OpenEXR, soundfile, pedalboard, fonttools. BPY: python com bpy 5.3.
cd "$(dirname "$0")"; set -e
export PY=${PY:-python3}; BPY=${BPY:-python3}
[ -f libfio.so ] || g++ -std=c++17 -O3 -march=native -ffast-math -shared -fPIC -pthread fio.cpp -o libfio.so
[ -f libpano.so ] || g++ -std=c++17 -O3 -march=native -ffast-math -shared -fPIC pano.cpp -o libpano.so
[ -f pano.npz ] || $PY pano.py                                     # simulacao da capa
$PY cena1.py "range(0,40)" 1080 1920 24 r1                         # cabelo, vista rasante
$PY cena1.py "range(40,120)" 1080 1920 20 r1b                      # HS raspado
$PY cena2.py "range(120,208)" 1080 1920 16 r2                      # CORTE em fios
$PY cena3.py "[160,*range(196,240)]" 1080 1920 16 r3               # BARBA em espuma
$PY cena3.py "range(240,280)" 1080 1920 16 r3b                     # espuma inchando
$BPY c1.py "[*range(0,40),*range(42,80)]" 810 1440 22 k1 4         # maquina
$BPY c2.py "range(133,182)" 810 1440 20 k2 4                       # tesoura
$BPY c3.py "range(197,243)" 810 1440 18 k3 4                       # navalha
$BPY c4.py "range(280,357)" 810 1440 22 k4 4                       # objetos da montagem
$BPY c5.py "range(360,460)" 810 1440 18 k5 4                       # capa e cadeira
$BPY c5.py "range(480,495)" 810 1440 12 k7 4                       # recuo da camera
$BPY c5.py "range(495,503)" 1080 1920 12 k7 4
FINAL=1 $BPY c5.py "range(463,473)" 1080 1920 18 k7 4              # cartao final
[ -f trilha.wav ] || $PY mix.py
./fecha.sh
