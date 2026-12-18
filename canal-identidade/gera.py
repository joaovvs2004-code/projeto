from PIL import Image, ImageDraw, ImageFont
import os
H = '/home/user/projeto'; O = f'{H}/canal-identidade'; S = '/tmp/claude-0/s/023091590406/scratchpad/fonts'
BG, INK, RED, YEL, CREAM, WHITE = (232,225,211), (21,21,21), (215,38,46), (255,204,31), (255,248,234), (255,255,255)
ANTON = lambda n: ImageFont.truetype(f'{S}/anton-latin-400-normal.ttf', n)
MONO = lambda n: ImageFont.truetype(f'{S}/space-mono-latin-700-normal.ttf', n)

def grid(im, step=54, col=(222,214,198)):
    d = ImageDraw.Draw(im)
    for x in range(0, im.width, step): d.line([(x,0),(x,im.height)], fill=col, width=2)
    for y in range(0, im.height, step): d.line([(0,y),(im.width,y)], fill=col, width=2)

def tag(d, xy, text, font, bg, fg=WHITE, border=INK, pad=(22,12), sh=9):
    x, y = xy
    bb = d.textbbox((0,0), text, font=font)
    w, h = bb[2]-bb[0]+pad[0]*2, bb[3]-bb[1]+pad[1]*2
    d.rectangle([x+sh, y+sh, x+w+sh, y+h+sh], fill=INK)
    d.rectangle([x, y, x+w, y+h], fill=bg, outline=border, width=7)
    d.text((x+pad[0]-bb[0], y+pad[1]-bb[1]), text, font=font, fill=fg)
    return w, h

# 1) Miniatura 1280x720 — modelo da série
def thumb(path, kicker, title_lines, accent, img=None, counter=(1,6), dado=None):
    im = Image.new('RGB', (1280,720), BG); grid(im)
    d = ImageDraw.Draw(im)
    if img:
        p = Image.open(img).convert('RGBA')
        p = p.resize((int(p.width*620/p.height), 620), Image.LANCZOS)
        im.paste(p, (1280-p.width-40, 720-p.height-20), p)
    tag(d, (40,36), kicker, MONO(30), INK, fg=CREAM, border=INK, pad=(16,8), sh=0)
    y = 120
    for i, line in enumerate(title_lines):
        bg = accent if i == len(title_lines)-1 else YEL
        w, h = tag(d, (48, y), line, ANTON(96), bg, fg=INK if bg==YEL else WHITE, sh=10)
        y += h + 34
    if dado:
        tag(d, (48, 600), dado, MONO(40), RED, fg=WHITE, sh=8)
    # contador de capítulos
    cx = 480
    for n in range(1, 7):
        on = n == counter[0]
        d.rectangle([cx, 40, cx+46, 96], fill=(RED if on else WHITE), outline=INK, width=5)
        d.text((cx+23, 68), str(n), font=MONO(26), fill=(WHITE if on else INK), anchor='mm')
        cx += 56
    im.save(path, quality=95)

thumb(f'{O}/miniatura_modelo_cr7.png', 'Nº 01 — NOVO DESAFIO', ['VOCÊ CONHECE','A HISTÓRIA DE','CRISTIANO','RONALDO?'], RED,
      img=f'{H}/cr7/public/img/cr7_real.png', counter=(1,6))
thumb(f'{O}/miniatura_modelo_capitulos.png', 'Nº 02 — A HISTÓRIA DO', ['SÃO PAULO','EM 5 CAPÍTULOS'], RED,
      img=None, counter=(2,5), dado='131 GOLS DO CENTENÁRIO')

# 2) Avatar 800x800 — monograma em alto contraste
av = Image.new('RGB', (800,800), INK); d = ImageDraw.Draw(av)
d.ellipse([20,20,780,780], fill=YEL, outline=WHITE, width=24)
d.ellipse([120,120,680,680], fill=INK)
d.text((400,380), 'FM', font=ANTON(230), fill=YEL, anchor='mm')
d.text((400,560), '⚽'.replace('⚽','●'), font=ANTON(60), fill=WHITE, anchor='mm')
av.save(f'{O}/avatar_800.png')

# 3) Banner 2560x1440 — área segura central 1546x423
bn = Image.new('RGB', (2560,1440), BG); grid(bn, 90)
d = ImageDraw.Draw(bn)
d.rectangle([0,1000,2560,1440], fill=INK)
d.rectangle([0,1000,2560,1020], fill=YEL)
tag(d, (507, 530), 'FUT MAIS', ANTON(260), YEL, fg=INK, pad=(60,30), sh=18)
tag(d, (507, 860), 'HISTÓRIA · ANÁLISE · RESENHA', MONO(64), RED, fg=WHITE, pad=(30,14), sh=12)
for n in range(1,7):
    x = 507 + (n-1)*250
    d.rectangle([x, 1100, x+200, 1200], fill=(RED if n==1 else WHITE), outline=INK, width=8)
    d.text((x+100, 1150), f'0{n}', font=MONO(56), fill=(WHITE if n==1 else INK), anchor='mm')
bn.save(f'{O}/banner_2560x1440.png', quality=95)
print('ok')
