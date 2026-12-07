#!/bin/sh
# Reconstrói o filme do zero: sh build.sh
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
cd "$LIB"
.venv/bin/python core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/nao-abra-a-porta.mp4" 24 0
python3 -c "import json;E=json.load(open('$HERE/events.json'));json.dump([{'t0':e['t'],'t1':e['t1'],'text':e['text']} for e in E['ev'] if e['type']=='cap'],open('$HERE/out/cues.json','w'))"
.venv/bin/python core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_pt.srt"
node core/render/still.mjs "$HERE" 20.0 --q nosub=1 --prefix pf_ --out "$HERE/out"
cp "$HERE/out/pf_20.0.jpg" "$HERE/poster.jpg"
