#!/usr/bin/env bash
# Depois do 3D (tools/render_todo.sh): amplia o plano 3D para 1080x1920, renderiza a composição (rótulos, legendas,
# contador, título), gera efeitos e música, mixa com a narração e confere o resultado. Uso: bash tools/finaliza.sh
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME=${REMOTION_CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p out
# 1. 720x1280 -> 1080x1920 (lanczos + nitidez leve)
ffmpeg -v error -y -i public/clips/veneza3d.mp4 -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:5:5:0" \
  -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p public/clips/veneza3d_1080.mp4
# 2. composição sem som
npx remotion render src/index.js Veneza out/muted.mp4 --muted --codec=h264 --crf=17 --concurrency=${CONC:-4} --browser-executable="$CHROME"
# 3. efeitos + música, mixagem com a narração
python3 tools/sfx.py
python3 tools/mix.py
# 4. conferência
python3 tools/qc.py out/veneza-final.mp4
