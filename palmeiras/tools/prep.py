"""Prepara as imagens em pixel art a partir das referências enviadas (ref/). Saída em public/img/, na resolução nativa
(cada pixel da imagem é um "pixel" da arte; o navegador amplia com image-rendering: pixelated).
Uso: python3 tools/prep.py"""
import cv2, numpy as np, os, json
R = 'ref/'; O = 'public/img/'
os.makedirs(O, exist_ok=True)

def crop(f, x0, y0, x1, y1): return cv2.imread(R + f)[y0:y1, x0:x1]

def pixel_art(img, wpx, k=24, sat=1.12, gamma=1.0, edge=70, dark=0.72, sepia=False, contrast=1.0):
    """reduz para wpx de largura, paleta de k cores (k-means), contornos escurecidos nas bordas fortes"""
    h, w = img.shape[:2]; hp = max(1, round(h * wpx / w))
    sm = cv2.resize(cv2.bilateralFilter(img, 9, 40, 9), (wpx, hp), interpolation=cv2.INTER_AREA).astype(np.float32)
    if contrast != 1.0: sm = np.clip((sm - 128) * contrast + 128, 0, 255)
    hsv = cv2.cvtColor(sm.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255)
    hsv[..., 2] = np.clip(255 * (hsv[..., 2] / 255) ** gamma, 0, 255)
    sm = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
    if sepia:
        gy = cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        sm = np.clip(np.dstack([gy * 150 + 20, gy * 205 + 25, gy * 235 + 30]), 0, 255).astype(np.uint8)
    rgb = sm.reshape(-1, 3).astype(np.float32)
    _, lab, cen = cv2.kmeans(rgb, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5), 4, cv2.KMEANS_PP_CENTERS)
    q = cen[lab.flatten()].reshape(hp, wpx, 3)
    lum = cv2.cvtColor(q.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    gx = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3); gy_ = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    mag = np.hypot(gx, gy_)
    # escurece só o lado mais escuro da borda (contorno de 1 pixel, como em sprite)
    dk = (mag > edge * 4) & (lum < cv2.dilate(lum, np.ones((3, 3))) - 18)
    q[dk] *= dark
    return np.clip(q, 0, 255).astype(np.uint8)

def save(name, im): cv2.imwrite(O + name, im); print(name, im.shape[1], 'x', im.shape[0])

# --- Toluca: comemoração (referência 2), recorte vertical no jogador ---
save('px_comemora.png', pixel_art(crop('comemora_toluca.jpg', 230, 570, 690, 1015), 112, 30, sat=1.15, edge=60))
# --- Toluca: o lance do gol (referência 1), para o cartão "o lance" ---
save('px_gol.png', pixel_art(crop('gol_toluca.jpg', 30, 588, 690, 995), 160, 30, sat=1.1, edge=60))
# --- títulos de 2026 ---
save('px_paulista.png', pixel_art(crop('paulista_2026.jpg', 30, 380, 690, 1205), 128, 30, sat=1.1))
save('px_liberta.png', pixel_art(crop('libertadores_2026.jpg', 30, 572, 690, 1012), 150, 30, sat=1.1))
save('px_copabr.png', pixel_art(crop('copa_brasil_2026.jpg', 30, 572, 690, 1012), 150, 30, sat=1.1))
save('px_tres_tacas.png', pixel_art(crop('tres_tacas.jpg', 30, 572, 690, 1012), 150, 26, sat=1.1))
# --- história: 1914 (foto do primeiro time) e 1942 (pintura com a bandeira) ---
save('px_1914.png', pixel_art(crop('palestra_1914.jpg', 30, 539, 690, 1046), 132, 10, sat=0, sepia=True, edge=55, contrast=1.15))
save('px_1942.png', pixel_art(crop('1942_bandeira.jpg', 30, 606, 690, 977), 150, 22, sat=1.05, edge=60))

# --- escudo do Palmeiras: lido célula a célula da grade de ponto-cruz enviada (106 x 109 células de 5 px) ---
g = cv2.imread(R + 'escudo_grade.jpg')
gray = cv2.cvtColor(g, cv2.COLOR_BGR2GRAY)
hsv = cv2.cvtColor(g, cv2.COLOR_BGR2HSV)
H, Wd = gray.shape
cells = []
for cy in range(0, (H - 2) // 5 + 1):
    y = int(round(1.5 + 5 * cy))
    if y + 1 >= H: break
    row = []
    for cx in range(0, (Wd - 3) // 5 + 1):
        x = int(round(2.5 + 5 * cx))
        if x + 1 >= Wd: break
        v = np.median(gray[y:y + 2, x:x + 2]); s = np.median(hsv[y:y + 2, x:x + 2, 1])
        row.append(1 if (v < 150 and s > 40) else 0)
    cells.append(row)
c = np.array(cells, np.uint8)
ys, xs = np.where(c == 1); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
hh, ww = c.shape
# o branco de dentro do círculo continua branco; fora do círculo fica transparente
yy, xx = np.mgrid[0:hh, 0:ww]; cyc, cxc = (hh - 1) / 2, (ww - 1) / 2; r = min(hh, ww) / 2
inside = ((yy - cyc) / (hh / 2)) ** 2 + ((xx - cxc) / (ww / 2)) ** 2 <= 1.0
GREEN = (58, 110, 11)   # BGR de #0b6e3a
im = np.zeros((hh, ww, 4), np.uint8)
im[inside & (c == 0)] = (255, 255, 255, 255)
im[c == 1] = (*GREEN, 255)
save('escudo_pal.png', im)
print('escudo', ww, 'x', hh)
