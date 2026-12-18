"""Conferência do vídeo final. Uso: python3 tools/qc.py out/veneza-final.mp4
- formato: 1080x1920, 30 fps, duração da linha do tempo (<= 90 s), número de quadros
- áudio: nenhum silêncio de 2 s ou mais; a narração está inteira e no lugar (correlação com voz.mp3 no atraso 0)
- imagem: quadros pretos e trechos congelados (o plano 3D é contínuo, não deve parar)
- texto: "Veneza" só a partir da revelação (legendas, rótulos e título)
- folha de contato: out/qc_folha.jpg"""
import json, os, re, subprocess, sys
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, 'out', 'veneza-final.mp4')
TL = json.load(open(os.path.join(H, 'src', 'timeline.json')))
ok = True
def check(cond, msg):
    global ok
    print(('OK   ' if cond else 'FALHA') + ' ' + msg); ok &= bool(cond)

pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', F], capture_output=True, text=True, check=True).stdout)
v = next(s for s in pr['streams'] if s['codec_type'] == 'video'); a = next(s for s in pr['streams'] if s['codec_type'] == 'audio')
dur = float(pr['format']['duration']); fps = eval(v['r_frame_rate'])
nf = int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', F],
                        capture_output=True, text=True).stdout.strip().strip(','))
check(v['width'] == 1080 and v['height'] == 1920, f"resolução {v['width']}x{v['height']}")
check(abs(fps - 30) < 1e-3, f'fps {fps:.3f}')
check(dur <= 90 and abs(dur - TL['dur']) < 0.1, f"duração {dur:.2f} s (linha do tempo {TL['dur']:.2f} s, máximo 90 s)")
check(nf == round(TL['dur'] * 30), f'quadros {nf} (esperado {round(TL["dur"] * 30)})')
check(a['codec_name'] == 'aac' and int(a['sample_rate']) == 48000, f"áudio {a['codec_name']} {a['sample_rate']} Hz {a.get('channels')} canais")

# silêncios
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', F, '-af', 'silencedetect=n=-45dB:d=1.0', '-f', 'null', '-'], capture_output=True, text=True).stderr
sil = [float(x) for x in re.findall(r'silence_duration: ([0-9.]+)', r)]
check(all(s < 2.0 for s in sil), f'silêncios (>= 1 s abaixo de -45 dB): {sil if sil else "nenhum"}')
lu = re.findall(r'I:\s+(-?[0-9.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', F, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)
print(f'     volume integrado {lu[-1] if lu else "?"} LUFS')

# narração inteira e no lugar: envelope da voz original x envelope do vídeo final
def pcm(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<i2').astype(np.float32) / 32768
vo, fi = pcm(os.path.join(H, 'narracao', 'voz.mp3')), pcm(F)
hop = 80  # 10 ms
def envl(x): n = len(x) // hop; return np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1))
ev, ef = envl(vo), envl(fi)
n = min(len(ev), len(ef)); ev, ef = ev[:n], ef[:n]
lags = range(-50, 51); cc = [np.corrcoef(ev[max(0, l):n + min(0, l)], ef[max(0, -l):n - max(0, l)])[0, 1] for l in lags]
best = list(lags)[int(np.argmax(cc))]
check(best == 0 and max(cc) > 0.7, f'narração alinhada (melhor atraso {best * 10} ms, correlação {max(cc):.3f})')
check(len(vo) / 8000 <= dur, f'narração {len(vo) / 8000:.2f} s cabe inteira no vídeo de {dur:.2f} s')

# imagem: preto e congelamento
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', F, '-vf', 'blackdetect=d=0.3:pic_th=0.95', '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
blk = re.findall(r'black_start:([0-9.]+) black_end:([0-9.]+)', r)
check(not blk, f'quadros pretos (>= 0,3 s): {blk if blk else "nenhum"}')
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', F, '-vf', 'freezedetect=n=0.0008:d=1.0', '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
frz = re.findall(r'freeze_start: ([0-9.]+)', r)
check(not frz, f'trechos congelados (>= 1 s): {frz if frz else "nenhum"}')

# "Veneza" só na revelação
t_rev = next(t for t, n in TL['scenes'] if n == 'revelacao')
falas = [(c[0], c[4][j][0]) for c in TL['cues'] for j, w in enumerate(c[3].split(' ')) if 'veneza' in w.lower()]
rot = [r['t0'] for r in json.load(open(os.path.join(H, 'src', 'rotulos.json'))) if 'VENEZA' in (r['txt'] + r.get('sub', '')).upper()]
vid = re.sub(r'//.*', '', open(os.path.join(H, 'src', 'Video.jsx')).read())   # sem comentários
tit = [float(x) for x in re.findall(r'<Titulo at=\{([0-9.]+)\}', vid)]
check(all(t >= t_rev for _, t in falas) and all(t >= t_rev for t in rot + tit) and 'VENEZA' not in re.sub(r"'VENEZA'", '', vid),
      f'"Veneza" só a partir da revelação ({t_rev:.2f} s): fala em {[round(t, 2) for _, t in falas]}, título em {tit}, rótulos {rot or "nenhum"}')

# folha de contato
d = os.path.join(H, 'out', 'qc'); os.makedirs(d, exist_ok=True)
ts = np.linspace(0.6, dur - 0.4, 24)
for i, t in enumerate(ts):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', F, '-frames:v', '1', '-vf', 'scale=270:480', os.path.join(d, f'q{i:02d}.png')], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(d, 'q%02d.png'), '-vf', 'tile=8x3', os.path.join(H, 'out', 'qc_folha.jpg')], check=True)
print('     folha de contato: out/qc_folha.jpg (' + ', '.join(f'{t:.1f}' for t in ts) + ' s)')
print('RESULTADO:', 'tudo certo' if ok else 'há falhas')
sys.exit(0 if ok else 1)
