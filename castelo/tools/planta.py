"""Planta fixa do terreno e do castelo (vista de cima, norte para cima), para manter a continuidade entre as cenas.
Saída: castelo/planta_castelo.png. Uso: python3 tools/planta.py"""
import os, math, random
from PIL import Image, ImageDraw, ImageFont

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 2                      # desenha em 2x e reduz (bordas suaves)
W, HT = 1080 * S, 1560 * S
TOP = 190 * S              # faixa do título
K = 4.75 * S               # pixels por metro
X0, Y0 = W / 2, TOP + 135 * K   # origem (centro do castelo)

def P(x, y): return (X0 + x * K, Y0 - y * K)
def R(x0, y0, x1, y1): a, b = P(x0, y1), P(x1, y0); return [a[0], a[1], b[0], b[1]]

F = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
fT, fB, fS = ImageFont.truetype(F % 'Bold', 40 * S), ImageFont.truetype(F % 'SemiBold', 21 * S), ImageFont.truetype(F % 'Regular', 19 * S)

img = Image.new('RGB', (W, HT), '#79bf4b'); d = ImageDraw.Draw(img)
random.seed(4)

# montanhas ao norte
for i in range(9):
    cx = -120 + i * 30 + random.uniform(-6, 6); h = random.uniform(20, 34)
    d.polygon([P(cx - 24, 104), P(cx, 104 + h), P(cx + 24, 104)], fill=['#9b96a6', '#8b8698', '#a9a4b3'][i % 3])
d.rectangle([0, P(0, 140)[1], W, P(0, 104)[1]], fill=None)

# monte (plataforma do castelo)
d.ellipse(R(-62, -60, 62, 62), fill='#8acb57')

# rio a oeste
rio = [(-58, 140), (-74, 95), (-82, 45), (-80, -5), (-74, -50), (-84, -100), (-100, -150)]
d.line([P(*p) for p in rio], fill='#2f9fbf', width=int(15 * K), joint='curve')
d.line([P(*p) for p in rio], fill='#45bfd3', width=int(10 * K), joint='curve')
# canal de entrada (NO) e de saída (SO) do fosso
d.line([P(-80, 40), P(-46, 40)], fill='#45bfd3', width=int(5 * K))
d.line([P(-46, -40), P(-76, -40)], fill='#45bfd3', width=int(5 * K))
d.rectangle(R(-63, 37, -60, 43), fill='#7a5230')                    # comporta

# floresta a leste e a sudeste
for _ in range(420):
    x, y = random.uniform(70, 120), random.uniform(-150, 100)
    if y < -60 and x < 60: continue
    r = random.uniform(2.6, 4.2); d.ellipse(R(x - r, y - r, x + r, y + r), fill=random.choice(['#2f6b3a', '#285d33', '#377a42']))
for _ in range(160):
    x, y = random.uniform(48, 75), random.uniform(-150, -88)
    r = random.uniform(2.6, 4.2); d.ellipse(R(x - r, y - r, x + r, y + r), fill=random.choice(['#2f6b3a', '#285d33', '#377a42']))
# acampamento dos invasores (borda da floresta, sudeste)
for tx, ty in [(78, -86), (86, -92), (80, -98), (90, -82)]:
    d.polygon([P(tx - 3, ty - 2.5), P(tx, ty + 3), P(tx + 3, ty - 2.5)], fill='#4b2a6b', outline='#2a173d')

# estrada vinda do sul até a entrada
d.line([P(0, -48), P(3, -85), P(14, -120), P(24, -150)], fill='#c9a36b', width=int(6 * K), joint='curve')

# mirante do apresentador (morro rochoso a sudoeste)
d.polygon([P(-64, -78), P(-58, -70), P(-49, -72), P(-46, -81), P(-52, -88), P(-61, -87)], fill='#9a9081', outline='#6f675c')
d.ellipse(R(-56.5, -80.5, -53.5, -77.5), fill='#2b3550')

# fosso (cena 5)
d.rounded_rectangle(R(-48, -48, 48, 48), radius=int(9 * K), fill='#2f9fbf')
d.rounded_rectangle(R(-46.8, -46.8, 46.8, 46.8), radius=int(8 * K), fill='#45bfd3')
d.rounded_rectangle(R(-40, -40, 40, 40), radius=int(5 * K), fill='#8acb57')

STONE, STONE_D, ROOF, WOOD = '#cfc7b8', '#8f8778', '#d4622f', '#8a5a33'
def muro(a, b, t=2.6):
    (x0, y0), (x1, y1) = a, b
    if x0 == x1: d.rectangle(R(x0 - t / 2, min(y0, y1), x0 + t / 2, max(y0, y1)), fill=STONE, outline=STONE_D)
    else: d.rectangle(R(min(x0, x1), y0 - t / 2, max(x0, x1), y0 + t / 2), fill=STONE, outline=STONE_D)

# muralha externa (cena 1), abertura ao sul
for a, b in [((-32, 32), (32, 32)), ((32, 32), (32, -32)), ((-32, 32), (-32, -32)), ((-32, -32), (-4, -32)), ((4, -32), (32, -32))]: muro(a, b)
# torres de canto redondas (cena 3)
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = 32 * sx, 32 * sy; d.ellipse(R(x - 4.6, y - 4.6, x + 4.6, y + 4.6), fill=STONE, outline=STONE_D, width=S * 2)
        d.ellipse(R(x - 3, y - 3, x + 3, y + 3), fill=ROOF)
# torres intermediárias da muralha externa (cena 11)
for x, y in [(-32, 0), (32, 0), (0, 32)]: d.rectangle(R(x - 3.4, y - 3.4, x + 3.4, y + 3.4), fill=STONE, outline=STONE_D, width=S * 2)
# portaria com duas torres em D (cena 10) e ponte levadiça (cena 8)
d.rectangle(R(-3, -47.5, 3, -35), fill=WOOD, outline='#5c3a1f', width=S * 2)
for sx in (-1, 1): d.ellipse(R(7 * sx - 4.2, -37.5, 7 * sx + 4.2, -29), fill=STONE, outline=STONE_D, width=S * 2)
d.rectangle(R(-4.5, -36, 4.5, -29), fill='#bdb4a3', outline=STONE_D, width=S * 2)
# muralha interna (cena 11) com portão desalinhado a leste
for a, b in [((-18, 18), (18, 18)), ((18, 18), (18, -18)), ((-18, 18), (-18, -18)), ((-18, -18), (5, -18)), ((11, -18), (18, -18))]: muro(a, b, 2.8)
for sx in (-1, 1):
    for sy in (-1, 1): x, y = 18 * sx, 18 * sy; d.rectangle(R(x - 3, y - 3, x + 3, y + 3), fill=STONE, outline=STONE_D, width=S * 2)
# núcleo inicial (já existe antes da cena 1): salão, celeiro, poço, casas
d.rectangle(R(-8, 9.5, 8, 15), fill=ROOF, outline='#8a3a17', width=S * 2)          # salão principal
d.rectangle(R(-15.5, -6, -10.5, 3), fill=WOOD, outline='#5c3a1f', width=S * 2)      # celeiro
d.ellipse(R(-11.5, -13.5, -8.5, -10.5), fill='#3a8fb0', outline=STONE_D, width=S * 2)  # poço
for x, y in [(25, 24), (-25, -24), (25, -24), (-25, 23)]: d.rectangle(R(x - 2.6, y - 2, x + 2.6, y + 2), fill=ROOF, outline='#8a3a17', width=S)
# fortaleza central / torre de menagem (cena 12)
d.rectangle(R(-7, -7, 7, 7), fill='#bdb4a3', outline=STONE_D, width=S * 3)
for sx in (-1, 1):
    for sy in (-1, 1): x, y = 7 * sx, 7 * sy; d.ellipse(R(x - 2.6, y - 2.6, x + 2.6, y + 2.6), fill=ROOF, outline='#8a3a17', width=S)
d.rectangle(R(4.5, -12, 7.5, -7), fill=WOOD)                                         # escada externa

# rótulos com linha guia
def rot(txt, sub, at, lab, anchor='l'):
    ax, ay = P(*at); lx, ly = P(*lab)
    d.line([ax, ay, lx, ly], fill='#1d2433', width=S * 2); d.ellipse([ax - 4 * S, ay - 4 * S, ax + 4 * S, ay + 4 * S], fill='#1d2433')
    w = max(d.textlength(txt, font=fB), d.textlength(sub, font=fS) if sub else 0); pad = 8 * S
    x = lx if anchor == 'l' else lx - w - 2 * pad; h = (26 + (22 if sub else 0)) * S
    d.rounded_rectangle([x, ly - h / 2 - pad / 2, x + w + 2 * pad, ly + h / 2 + pad / 2], radius=6 * S, fill='#fff8e6', outline='#1d2433', width=S * 2)
    d.text((x + pad, ly - h / 2), txt, font=fB, fill='#1d2433')
    if sub: d.text((x + pad, ly - h / 2 + 25 * S), sub, font=fS, fill='#4a5262')

rot('Montanhas', 'fundo de quase todas as cenas', (-40, 112), (-108, 122))
rot('Rio', 'abastece o fosso', (-80, 70), (-108, 84))
rot('Comporta e canal', 'cena 5', (-61, 40), (-108, 52))
rot('Floresta', 'de onde saem os invasores', (95, 60), (112, 82), 'r')
rot('Acampamento dos invasores', 'cenas 2, 4, 6, 13–16', (84, -90), (112, -60), 'r')
rot('Estrada', 'chega à entrada pelo sul', (8, -103), (112, -128), 'r')
rot('Mirante do apresentador', 'cenas 1, 3, 17, 18', (-55, -79), (-108, -112))
rot('Fosso', 'cena 5', (-44, -10), (-108, -24))
rot('Muralha externa', 'cena 1', (-32, 16), (-108, 10))
rot('Torres de canto', 'cena 3', (-32, 32), (-108, 36))
rot('Torres intermediárias', 'cena 11', (32, 0), (112, 4), 'r')
rot('Ponte levadiça', 'cena 8', (3, -44), (112, -38), 'r')
rot('Portaria e portão reforçado', 'cena 10', (11, -33), (112, -22), 'r')
rot('Muralha interna', 'portão desalinhado · cena 11', (18, 8), (112, 22), 'r')
rot('Fortaleza central', 'cena 12', (-7, 0), (-108, -4))
rot('Salão, celeiro e poço', 'já existem antes da cena 1', (8, 13), (112, 48), 'r')

# título e bússola
d.rectangle([0, 0, W, TOP], fill='#1d2433')
d.text((44 * S, 36 * S), 'Planta fixa do castelo e do terreno', font=fT, fill='#ffffff')
d.text((44 * S, 96 * S), 'Vista de cima, norte para cima. A posição de cada peça não muda entre as cenas.', font=fS, fill='#c9cfdb')
d.text((44 * S, 126 * S), 'Uso interno de continuidade (não serve de referência de estilo para o gerador).', font=fS, fill='#c9cfdb')
cx, cy = W - 80 * S, 95 * S
d.polygon([(cx, cy - 46 * S), (cx - 16 * S, cy + 8 * S), (cx + 16 * S, cy + 8 * S)], fill='#ffd24a')
d.text((cx - 9 * S, cy + 14 * S), 'N', font=fB, fill='#ffffff')
# escala
x, y = 44 * S, HT - 50 * S
d.rectangle([x, y, x + 20 * K, y + 8 * S], fill='#1d2433'); d.text((x + 20 * K + 12 * S, y - 9 * S), '20 m', font=fS, fill='#1d2433')

img.resize((W // S, HT // S), Image.LANCZOS).save(os.path.join(H, 'planta_castelo.png'))
print('ok')
