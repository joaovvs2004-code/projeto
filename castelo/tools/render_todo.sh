#!/bin/bash
# Renderiza o mundo 3D do castelo inteiro (tempo global) em pedaços de quadros, 4 de cada vez (o SwiftShader usa 1 núcleo
# por processo), e junta tudo em public/clips/castelo3d.mp4 (720x1280). Uso: bash tools/render_todo.sh [largura altura]
cd "$(dirname "$0")/.." || exit 1
W=${1:-720}; H=${2:-1280}; N=2252; P=60
mkdir -p public/clips/pedacos logs
K=$(( (N + P - 1) / P ))
seq 0 $((K - 1)) | xargs -P 4 -I{} bash -c '
  i={}; a=$((i*'$P')); b=$(( (i+1)*'$P' )); [ $b -gt '$N' ] && b='$N'
  f=public/clips/pedacos/p$(printf %02d $i).mp4
  [ -s $f ] && exit 0
  (cd tools/r3d && node render.cjs todo video ../../$f.tmp.mp4 '$W' '$H' $a $b) > logs/p$(printf %02d $i).log 2>&1 && mv $f.tmp.mp4 $f'
ls public/clips/pedacos/p*.mp4 | grep -v tmp | sort | sed "s|^public/clips/|file '|; s|$|'|" > public/clips/lista.txt
ffmpeg -v error -y -f concat -safe 0 -i public/clips/lista.txt -c copy public/clips/castelo3d.mp4
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height -of csv=p=0 public/clips/castelo3d.mp4
