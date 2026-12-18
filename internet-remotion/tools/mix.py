"""Mixagem final: vídeo sem som (out/muted.mp4) + narração pronta (narracao/voz.mp3, sem cortes nem aceleração)
+ efeitos (out/sfx.wav). Os efeitos abaixam sozinhos enquanto a voz fala (compressor ligado à voz).
Saída: out/internet-final.mp4 com a duração exata do áudio. Uso: python3 tools/mix.py"""
import json, os, subprocess
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUR = json.load(open(os.path.join(H, 'src', 'timeline.json')))['dur']
v, voz, fx = (os.path.join(H, p) for p in ('out/muted.mp4', 'narracao/voz.mp3', 'out/sfx.wav'))
out = os.path.join(H, 'out', 'internet-final.mp4')
graph = ('[2:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.55[fx];'
         f'[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur={DUR},asplit=2[n1][n2];'
         '[fx][n1]sidechaincompress=threshold=0.04:ratio=8:attack=15:release=280[duck];'
         '[n2][duck]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-i', voz, '-i', fx, '-filter_complex', graph, '-map', '0:v', '-map', '[a]',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', str(DUR), out], check=True)
print('ok', out)
