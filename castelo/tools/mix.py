"""Mixagem final do castelo: vídeo sem som (out/muted.mp4) + narração pronta (narracao/voz.mp3, sem cortes nem aceleração)
+ efeitos de ambiente e obra (out/sfx.wav, sem música). Os efeitos abaixam sozinhos enquanto a voz fala (compressor ligado à voz).
Volume final em -14 LUFS com ganho linear (duas passagens do loudnorm), sem mexer na dinâmica da voz.
Saída: out/castelo-final.mp4 com a duração exata da linha do tempo. Uso: python3 tools/mix.py"""
import json, os, re, subprocess
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUR = json.load(open(os.path.join(H, 'src', 'timeline.json')))['dur']
v, voz, fx = (os.path.join(H, p) for p in ('out/muted.mp4', 'narracao/voz.mp3', 'out/sfx.wav'))
out = os.path.join(H, 'out', 'castelo-final.mp4')
pre = ('[2:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.42[fx];'
       f'[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur={DUR},asplit=2[n1][n2];'
       '[fx][n1]sidechaincompress=threshold=0.05:ratio=5:attack=20:release=320[duck];'
       '[n2][duck]amix=inputs=2:normalize=0:duration=first')
ins = ['-i', v, '-i', voz, '-i', fx]
# 1ª passagem: mede
r = subprocess.run(['ffmpeg', '-hide_banner', '-y', *ins, '-filter_complex', pre + ',loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[a]',
                    '-map', '[a]', '-t', str(DUR), '-f', 'null', '-'], capture_output=True, text=True, check=True)
m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr).group(0))
ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}")
# 2ª passagem: aplica
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', pre + ',' + ln + ',aresample=48000[a]', '-map', '0:v', '-map', '[a]',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', str(DUR), '-movflags', '+faststart', out], check=True)
print('ok', out, 'medido', m['input_i'], 'LUFS')
