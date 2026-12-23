#!/bin/bash
# Refaz o filme do zero (cerca de 1 hora em 4 nucleos). Quadro pronto nao e refeito: pode parar e chamar de novo.
# PY: python com numpy, scipy, opencv, OpenEXR, soundfile, pedalboard, pillow (com raqm), onnx e onnxruntime
cd "$(dirname "$0")"; set -e; PY=${PY:-python3}; export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for f in ambar escuro dupla verde pad; do [ -f fotos/$f.png ] || { echo "falta fotos/$f.png (ver LEIAME.md)"; exit 1; }; done
[ -f libolho.so ] || g++ -O3 -march=native -ffast-math -fno-finite-math-only -shared -fPIC -std=c++17 -o libolho.so olho.cpp
for t in iris pele ouro veias; do [ -f tex_$t.npz ] || $PY tex.py $t & done; wait
if [ ! -f fotos/verde_3x.png ]; then mkdir -p sr/m; (cd sr && npm pack @upscalerjs/esrgan-medium@1.0.0 >/dev/null && tar xzf upscalerjs-esrgan-medium-1.0.0.tgz -C m); $PY amplia.py ambar escuro dupla verde pad; fi
[ -f trilha.wav ] || $PY trilha.py
rm -f q/.r*; mkdir -p q pf
for i in 0 1 2 3; do $PY fila.py $i 4 & done; wait          # 3D
for i in 0 1 2 3; do $PY continua.py 0 522 & done; wait      # montagem
./fecha.sh
