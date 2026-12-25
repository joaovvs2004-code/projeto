#!/bin/bash
# Refaz o filme do zero (cerca de 1 hora em 4 nucleos). Quadro pronto nao e refeito: pode parar e chamar de novo.
# PY: python com numpy, scipy, opencv, soundfile, pedalboard, fonttools, pillow. OIDN: caminho de libOpenImageDenoise.so.2 (vem no pacote bpy, em bpy/lib).
cd "$(dirname "$0")"; set -e; PY=${PY:-python3}; export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 TH=1
[ -f libletras.so ] || g++ -O3 -march=native -ffast-math -shared -fPIC -pthread -o libletras.so letras.cpp
[ -f f1/hd/0275.png ] || { mkdir -p f1/hd; ffmpeg -y -v error -i ../thrdxi-filme/thrdxi.mp4 -vf "select=between(n\,190\,275)" -fps_mode passthrough -start_number 190 f1/hd/%04d.png; }      # o primeiro filme, que passa no celular
[ -f site/q/061.jpg ] || { (cd ../thrdxi-site && npm ci && npm run build); node site/filma.js site/q 62; }      # o site real, filmado quadro a quadro (pede playwright)
[ -f trilha.wav ] || $PY trilha.py
mkdir -p q; rm -f q/.r*
$PY -c "import filme"                                       # monta atlas.npz uma vez so
for i in 0 1 2 3; do $PY fila.py $i 4 q & done; wait
n=$(ls q/ | grep -c '^[0-9]*\.png$'); [ "$n" = 589 ] || { echo "faltam quadros: $n"; exit 1; }
ffmpeg -y -v error -framerate 30 -i q/%04d.png -i trilha.wav -map 0:v -map 1:a -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709,setsar=1" -c:v libx264 -profile:v high -level 4.2 -preset slow -crf ${CRF:-18} -maxrate 12500k -bufsize 18M -g 30 -bf 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest thrdxi-2.mp4
ls -l thrdxi-2.mp4; ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration,color_space,color_transfer,color_primaries,color_range -of compact thrdxi-2.mp4
$PY narra.py      # thrdxi-2-narrado.mp4: o mesmo filme com a voz
