"""Mixagem final: vídeo (out/muted.mp4) + efeitos (out/sfx_synth.wav) + narração (public/narracao.wav, se existir).
Os efeitos abaixam sozinhos enquanto a voz fala (compressor ligado à voz), para nunca atrapalhar a compreensão.
Saída: out/final.mp4 (com voz) ou out/final-sem-voz.mp4 (só efeitos). Uso: python3 tools/mix.py"""
import os, subprocess
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
v = os.path.join(H, 'out', 'muted.mp4'); fx = os.path.join(H, 'out', 'sfx_synth.wav'); nar = os.path.join(H, 'public', 'narracao.wav')
if os.path.exists(nar):
    out = os.path.join(H, 'out', 'final.mp4')
    graph = ('[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.5[fx];'
             '[2:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[n1][n2];'
             '[fx][n1]sidechaincompress=threshold=0.04:ratio=8:attack=15:release=280[duck];'
             '[n2][duck]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]')
    cmd = ['ffmpeg', '-v', 'error', '-y', '-i', v, '-i', fx, '-i', nar, '-filter_complex', graph]
else:
    out = os.path.join(H, 'out', 'final-sem-voz.mp4')
    cmd = ['ffmpeg', '-v', 'error', '-y', '-i', v, '-i', fx, '-filter_complex', '[1:a]loudnorm=I=-16:TP=-1.5:LRA=11[a]']
cmd += ['-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', out]
subprocess.run(cmd, check=True); print('ok', out)
