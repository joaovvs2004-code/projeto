#!/bin/bash
# uso: ./fila.sh nome1 nome2 ...   (renderiza cada cena em public/clips/<nome>.mp4, 1080x1920)
cd "$(dirname "$0")"
mkdir -p ../../public/clips logs
for c in "$@"; do
  echo "[$(date +%T)] inicio $c"
  node render.cjs "$c" video "../../public/clips/$c.mp4" 1080 1920 > "logs/$c.log" 2>&1 && echo "[$(date +%T)] ok $c" || echo "[$(date +%T)] FALHOU $c"
done
