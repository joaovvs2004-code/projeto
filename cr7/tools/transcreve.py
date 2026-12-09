"""Transcrição da narração por trechos entre pausas (Whisper small via sherpa-onnx, offline).
Cada trecho entre duas respirações vira uma frase com início e fim exatos; o texto de cada trecho é do Whisper.
Saída: narracao/trechos.json [[início, fim, texto], ...]. Uso: python3 tools/transcreve.py <pasta do modelo>"""
import json, os, subprocess, sys, re
import numpy as np, sherpa_onnx
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = sys.argv[1]; SR = 16000
voz = os.path.join(H, 'narracao', 'voz.mp3')
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', voz, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
log = subprocess.run(['ffmpeg', '-i', voz, '-af', 'silencedetect=noise=-38dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
ss = [float(v) for v in re.findall(r'silence_start: ([0-9.]+)', log)]; se = [float(v) for v in re.findall(r'silence_end: ([0-9.]+)', log)]
cuts = [0.0] + [(a + b) / 2 for a, b in zip(ss, se)] + [len(x) / SR]
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f'{M}/small-encoder.int8.onnx', decoder=f'{M}/small-decoder.int8.onnx',
                                                tokens=f'{M}/small-tokens.txt', language='pt', task='transcribe', num_threads=4)
out = []
for a, b in zip(cuts[:-1], cuts[1:]):
    if b - a < 0.15: continue
    seg = x[int(a * SR):int(b * SR)]
    # início/fim reais da voz dentro do trecho (energia)
    fr = 160; e = np.sqrt(np.convolve(seg ** 2, np.ones(fr) / fr, 'same')); on = np.where(e > 0.012)[0]
    if len(on) == 0: continue
    s = rec.create_stream(); s.accept_waveform(SR, np.concatenate([np.zeros(SR // 4, np.float32), seg, np.zeros(SR // 4, np.float32)])); rec.decode_stream(s)
    out.append([round(a + on[0] / SR, 3), round(a + on[-1] / SR, 3), s.result.text.strip()])
    print(f'{out[-1][0]:6.2f}-{out[-1][1]:6.2f}  {out[-1][2]}')
json.dump(out, open(os.path.join(H, 'narracao', 'trechos.json'), 'w'), ensure_ascii=False, indent=0)
