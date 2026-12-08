"""Sincroniza a narração da ElevenLabs (narracao/elevenlabs-composicao.mp3) com o vídeo original de 113 s.
Cada fala é recortada do áudio (sem o título narrado no começo) e colocada exatamente no início da sua legenda.
A legenda passa a ser o texto que a voz fala, com o tempo real de cada palavra (narracao/palavras-whisper.json,
transcrição local), e a boca do Sr. SabeTudo segue esses mesmos tempos.
Saída: public/narracao.wav (113 s) e as falas com tempos em src/timeline.json. Uso: python3 tools/narracao_sync.py"""
import json, os, subprocess, wave
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TLP = os.path.join(H, 'src', 'timeline.json'); TL = json.load(open(TLP))
W = json.load(open(os.path.join(H, 'narracao', 'palavras-whisper.json')))   # [início, fim, palavra, prob]
SR = 48000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(H, 'narracao', 'elevenlabs-composicao.mp3'),
                      '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32).copy(); NX = len(x) / SR

# (índice da 1ª palavra, índice depois da última, texto da legenda; *palavra* = destaque amarelo, grupos para palavras unidas)
LINHAS = [
    (10, 20, 'Se eu te mostrasse o que acontece *dentro* *de* *você.*'),
    (20, 34, 'Hoje vou te explicar o que acontece no seu corpo quando você toma *energético.*'),
    (34, 46, 'Quando você toma *energético,* a *cafeína* começa a agir no seu *cérebro.*'),
    (46, 64, 'Ela se encaixa nos *receptores* do cérebro, *bloqueando* a *adenosina,* que ajuda o corpo a perceber o resultado.'),
    (64, 72, 'Mais *alerta,* mesmo que o corpo precise *descansar.*'),
    (72, 82, 'Mas não é só o cérebro que sente os efeitos.'),
    (82, 96, 'Conforme a dose e a sensibilidade, o *coração* pode acelerar e a *pressão* subir.'),
    (96, 101, 'Algumas pessoas também sentem *palpitações.*'),
    (101, 110, 'E o efeito da *cafeína* pode durar *várias* *horas.*'),
    (110, 124, 'Você pode ter dificuldade para *dormir,* mesmo que o efeito do energético tenha passado.'),
    (124, 139, 'E o sono ruim faz você acordar *cansado* e querer mais uma *lata* de energético.'),
    (139, 147, 'Outro detalhe que muita gente ignora: o *açúcar.*'),
    (147, 159, 'Algumas versões têm muito *açúcar.* Em excesso: *peso,* *cáries* e problemas *metabólicos.*'),
    (159, 167, '*Atenção:* *crianças* e *adolescentes* devem evitar bebidas energéticas.'),
    (167, 180, 'Adultos: observem o *limite* de *cafeína* do dia: café, energéticos e pré-treino.', {11: [178, 179]}),
    (180, 191, 'E você? Toma energético *todos* *os* *dias,* *às* *vezes* ou *nunca?*'),
    (191, 203, 'Comenta aqui e compartilha com quem precisa saber o dia a dia.'),
    (203, 208, 'Siga o *Sr.* *SabeTudo!*', {3: [206, 207]}),
]
assert len(LINHAS) == len(TL['cues'])

# Início e fim da voz de cada fala no áudio da ElevenLabs (segundos). Medidos pela energia na faixa da fala
# (300 a 3400 Hz, contínua por 80 ms), conferidos com a transcrição. Esse áudio é uma "composition": tem efeitos
# sonoros da ElevenLabs entre as falas (batidas de coração, estalos), que ficam de fora. A voz de 0,00 a 3,13 s é o
# título do vídeo narrado e não entra; o "e..." cortado no fim do arquivo (83,90 s) também não.
LIMITES = [(4.00, 6.62), (7.52, 11.53), (12.00, 15.92), (16.62, 22.68), (22.98, 26.12), (26.76, 29.04),
           (31.02, 35.66), (36.27, 38.56), (39.00, 41.75), (42.30, 46.91), (47.04, 52.00), (52.76, 55.93),
           (56.48, 62.62), (63.00, 67.32), (67.93, 73.70), (74.03, 78.38), (78.95, 82.24), (82.76, 83.84)]
on = [l[0] for l in LIMITES]; off = [l[1] for l in LIMITES]

# Efeitos sonoros da ElevenLabs que caem dentro de uma fala, nas pausas entre palavras: batidas graves
# (mais de 2/3 da energia abaixo de 200 Hz), sem voz. São silenciados com rampas de 15 ms. Os sons agudos
# nessas pausas são o "s" final das palavras (palpitações, horas, energéticas, dias) e ficam.
BATIDAS = [(29.10, 29.30), (33.08, 33.30), (44.17, 44.38), (60.31, 60.45), (74.39, 74.52), (78.34, 78.47)]
for a, b in BATIDAS:
    for (w0, w1, ww, _) in W:
        assert not (w0 < b and w1 > a), ('batida sobre palavra', ww)
    i, j, r = int(a * SR), int(b * SR), int(0.015 * SR)
    x[i:j] = 0
    x[i - r:i] *= np.linspace(1, 0, r); x[j:j + r] *= np.linspace(0, 1, r)

PRE, POST = 0.04, 0.10
out = np.zeros(int(TL['dur'] * SR), np.float32); cues = []
for i, (a, b, text, *grp) in enumerate(LINHAS):
    t0 = TL['cues'][i][0]; t1 = TL['cues'][i + 1][0] - 0.2 if i < len(LINHAS) - 1 else TL['capEnd']
    grp = grp[0] if grp else {}
    toks = text.split(' '); groups = []; k = a
    for j in range(len(toks)):
        g = grp.get(j, [k]); groups.append(g); k = g[-1] + 1
    assert k == b, (i, k, b)
    # recorte com fade curto, colocado para a voz começar exatamente em t0
    s, f_ = on[i] - PRE, off[i] + POST
    seg = x[int(s * SR):int(f_ * SR)].copy(); fd = int(0.012 * SR)
    seg[:fd] *= np.linspace(0, 1, fd); seg[-fd:] *= np.linspace(1, 0, fd)
    p = int((t0 - PRE) * SR); out[p:p + len(seg)] += seg
    # tempo real de cada palavra no vídeo
    times = []; last = t0
    for g in groups:
        ws = max(W[g[0]][0], on[i]); we = min(W[g[-1]][1], off[i])
        st = max(last, t0 + ws - on[i]); en = max(st + 0.08, t0 + we - on[i])
        times.append([round(st, 3), round(en, 3)]); last = st + 0.03
    times[0][0] = t0
    fim = t0 + off[i] - on[i]
    cues.append([t0, text, times])
    print(f'fala {i + 1:2d}: voz {on[i]:6.2f}-{off[i]:6.2f} s ({off[i] - on[i]:4.2f} s) -> vídeo {t0:6.2f}-{fim:6.2f}  folga até a legenda sair {t1 - fim:+.2f} s | {text.replace("*", "")}')
TL['cues'] = cues
json.dump(TL, open(TLP, 'w'), ensure_ascii=False, indent=1)
pk = np.abs(out).max(); out = out / pk * 0.89
w = wave.open(os.path.join(H, 'public', 'narracao.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close()
print('título narrado (0,00 a 3,13 s do áudio) removido')
