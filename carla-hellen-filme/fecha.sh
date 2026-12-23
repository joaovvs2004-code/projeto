#!/bin/bash
# codifica os 522 quadros de q/ com a trilha
cd "$(dirname "$0")"; set -e
n=$(ls q/ | grep -c '^[0-9]*\.png$'); [ "$n" = 522 ] || { echo "faltam quadros: $n"; exit 1; }
ffmpeg -y -v error -framerate 30 -i q/%04d.png -i trilha.wav -map 0:v -map 1:a -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709,setsar=1" -c:v libx264 -profile:v high -level 4.2 -preset slow -crf ${CRF:-18} -maxrate 12500k -bufsize 18M -g 30 -bf 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest carla-hellen-studio.mp4
ls -l carla-hellen-studio.mp4; ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration,color_space,color_transfer,color_primaries,color_range -of compact carla-hellen-studio.mp4
