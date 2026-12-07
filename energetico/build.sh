#!/bin/bash
# Reconstrói o filme: render, trilha, masterização (-14 LUFS) e mux.
set -e; cd "$(dirname "$0")"; LIB=${LIB:-/root/lemo-opuscar}
node $LIB/core/render/video_recycle.mjs "$PWD" --fps 24 --workers 8 --size 1080x1920 --out out/video.mp4
$LIB/.venv/bin/python mix.py
J=$(ffmpeg -i out/mix.wav -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -y -i out/mix.wav -af "loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 out/master.wav
ffmpeg -y -i out/video.mp4 -i out/master.wav -map 0:v -map 1:a -c:v libx264 -crf 24 -tune grain -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest energetico.mp4
