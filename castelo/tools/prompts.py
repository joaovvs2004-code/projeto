"""Monta PROMPTS_PRONTOS.txt e cenas.csv a partir do ROTEIRO.md (fonte única).
Cada bloco ```prompt``` recebe os blocos fixos (```lock NOME```) no lugar das etiquetas [NOME] e o prompt negativo no fim.
Uso: python3 tools/prompts.py"""
import os, re, csv

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
md = open(os.path.join(H, 'ROTEIRO.md'), encoding='utf-8').read()
FPS = 30

locks = dict(re.findall(r'```lock (\w+)\n(.*?)\n```', md, re.S))
cenas = re.findall(r'### Cena (\d+) — (.+?) · ([\d,]+)–([\d,]+) s \(([\d,]+) s · gerar (\d+) s\)\n\n\*\*Narração:\*\* (.+?)\n.*?```prompt\n(.*?)\n```', md, re.S)
assert len(cenas) == 18, len(cenas)
num = lambda s: float(s.replace(',', '.'))

out = ['CONSTRUINDO UM CASTELO MEDIEVAL — PROMPTS PRONTOS (18 cenas, 9:16, 75,08 s)',
       'Gerado a partir de ROTEIRO.md. Cada prompt já traz os blocos fixos de estilo, personagem, mundo e elenco, e o prompt negativo.',
       'Referência de personagem em todas as cenas em que o apresentador aparece: ref/apresentador_soldado.png (só como referência de personagem, nunca como quadro inicial).',
       'Gere os clipes sem áudio (ou descarte o som gerado); a narração e os efeitos entram na montagem.', '']
out += ['=' * 100, 'OPCIONAL: PERFIL E COSTAS DO APRESENTADOR (editando ref/apresentador_soldado.png, se o gerador errar a roupa vista de lado ou de costas)', '=' * 100,
        'Character turnaround sheet of the presenter on a plain light background: front view, three-quarter view, side profile and back view, '
        'full body, neutral standing pose with a friendly smile. Keep the character, face, outfit and proportions of the reference image exactly; '
        'only add the missing angles.\n\n' + locks['APRESENTADOR'] + '\n\n' + locks['ESTILO'].replace('Vertical 9:16 frame, smooth cinematic camera, 30 fps, ', 'Horizontal 16:9 sheet, ') +
        '\n\n' + locks['NEGATIVO'], '']
rows = []
for n, titulo, a, b, dur, ger, narr, prompt in cenas:
    a, b, dur = num(a), num(b), num(dur)
    full = prompt
    for k in ('ESTILO', 'APRESENTADOR', 'MUNDO', 'PERSONAGENS'):
        full = full.replace(f'[{k}]', '\n\n' + locks[k])
    full = re.sub(r'\n[ \t]*\n(\s*\n)+', '\n\n', full).replace('\n\n\n', '\n\n').strip() + '\n\n' + locks['NEGATIVO']
    assert '[' not in full, n
    out += ['=' * 100, f'CENA {n} — {titulo.upper()}', f'Tempo: {a:.2f}–{b:.2f} s ({dur:.2f} s) · gerar {ger} s · cortar em {round(a * FPS)}–{round(b * FPS)} (quadros a 30 fps)',
            f'Narração: {narr}', '=' * 100, full, '']
    rows.append([n, titulo, f'{a:.2f}', f'{b:.2f}', f'{dur:.2f}', ger, round(a * FPS), round(b * FPS), re.sub(r'\*', '', narr)])

open(os.path.join(H, 'PROMPTS_PRONTOS.txt'), 'w', encoding='utf-8').write('\n'.join(out))
with open(os.path.join(H, 'cenas.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['cena', 'titulo', 'inicio_s', 'fim_s', 'duracao_s', 'gerar_s', 'quadro_inicio', 'quadro_fim', 'narracao'])
    w.writerows(rows)
# conferências: cortes encadeados e fim igual à voz
for r0, r1 in zip(rows, rows[1:]): assert r0[3] == r1[2], (r0[0], r1[0])
assert rows[0][2] == '0.00' and rows[-1][3] == '75.08'
for r in rows: assert abs(float(r[3]) - float(r[2]) - float(r[4])) < 0.011, r[0]
print(len(rows), 'cenas;', sum(len(x) for x in out), 'caracteres')
