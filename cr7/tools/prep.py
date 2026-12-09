"""Prepara as imagens do vídeo a partir das referências enviadas (ref/): recortes, fundo removido e camisas recoloridas.
Saída em public/img/. Uso: python3 tools/prep.py"""
import cv2, numpy as np, os
R = 'ref/'; O = 'public/img/'
os.makedirs(O, exist_ok=True)

def cutout(img, tol, seeds=None):
    h, w = img.shape[:2]
    mask = np.zeros((h + 2, w + 2), np.uint8)
    flags = 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8)
    if seeds is None:
        seeds = [(x, 0) for x in range(0, w, 20)] + [(0, y) for y in range(0, h, 20)] + [(w - 1, y) for y in range(0, h, 20)]
    for s in seeds:
        if mask[s[1] + 1, s[0] + 1] == 0:
            cv2.floodFill(img.copy(), mask, s, 0, (tol,) * 3, (tol,) * 3, flags)
    bg = mask[1:-1, 1:-1] > 0
    bg = cv2.morphologyEx(bg.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
    a = np.where(bg, 0, 255).astype(np.uint8)
    return np.dstack([img, a])

def save(name, rgba): cv2.imwrite(O + name, rgba); print(name, rgba.shape)

# --- CR7 com a camisa de Portugal (base para os outros uniformes) ---
pt = cv2.imread(R + 'cr7_portugal.jpg')
h, w = pt.shape[:2]
ptc = cutout(pt, 26, [(102, 776), (110, 820), (655, 776), (645, 820)] + [(x, 0) for x in range(0, w, 16)] + [(0, y) for y in range(0, 380, 16)] + [(w - 1, y) for y in range(0, 380, 16)] + [(x, h - 1) for x in list(range(0, 90, 6)) + list(range(660, w, 6))] + [(0, y) for y in range(1100, h, 8)] + [(w - 1, y) for y in range(1100, h, 8)])
save('cr7_portugal.png', ptc)

# --- comemoração no Manchester United (fundo branco) ---
mu = cv2.imread(R + 'cr7_mu_comemora.jpg')
muc = cutout(mu, 22)
muc[..., 3][(mu.min(2) > 244)] = 0   # buracos brancos entre braços e cabeça
save('cr7_mu.png', muc)

# --- retrato de terno (fundo roxo) ---
tn = cv2.imread(R + 'cr7_terno.jpg')
h, w = tn.shape[:2]
save('cr7_terno.png', cutout(tn, 14, [(x, 0) for x in range(0, w, 16)] + [(0, y) for y in range(0, 470, 16)] + [(w - 1, y) for y in range(0, 470, 16)]))

# --- recortes das capturas de tela ---
def crop(f, x0, y0, x1, y1): return cv2.imread(R + f)[y0:y1, x0:x1]
cv2.imwrite(O + 'jogo_pixel.png', crop('jogo_pixel.jpg', 30, 608, 690, 973))
cv2.imwrite(O + 'bernabeu.png', crop('bernabeu.jpg', 30, 331, 690, 1254))
cv2.imwrite(O + 'estadio3d.png', crop('estadio3d.jpg', 30, 608, 690, 976))
cv2.imwrite(O + 'escudo_nassr.png', crop('nassr.jpg', 40, 470, 680, 1112))
cv2.imwrite(O + 'escudo_mu.png', crop('mu.jpg', 100, 600, 600, 1100))
cv2.imwrite(O + 'escudo_juve.png', crop('juve.jpg', 30, 470, 690, 1110))
cv2.imwrite(O + 'escudo_rm.png', crop('bernabeu.jpg', 325, 590, 425, 795))

# --- uniformes: recolore a camisa vermelha da imagem de Portugal (mesma pose em todos os clubes) ---
hsv = cv2.cvtColor(pt, cv2.COLOR_BGR2HSV).astype(np.float32)
H_, S_, V_ = hsv[..., 0], hsv[..., 1] / 255, hsv[..., 2] / 255
alpha = ptc[..., 3] > 0
red = alpha & ((H_ <= 7) | (H_ >= 168)) & (((S_ > 0.5) & (V_ > 0.22)) | ((S_ > 0.22) & (V_ > 0.6)))
yy, xx = np.mgrid[0:pt.shape[0], 0:pt.shape[1]]
red &= yy > 330                                   # abaixo do pescoço (não toca o rosto)
vm = np.median(V_[red])
shade = np.clip(V_ / vm, 0.45, 1.35)[..., None]   # luz e sombra da camisa original
# logos de Portugal e da Puma: tapados com a cor da camisa
logos = np.zeros(pt.shape[:2], bool)
logos[560:690, 455:585] = True; logos[575:625, 225:310] = True
logos &= alpha
sh_img = np.clip(shade[..., 0] * 160, 0, 255).astype(np.uint8)
sh_img = cv2.inpaint(sh_img, (logos * 255).astype(np.uint8), 9, cv2.INPAINT_TELEA)
shade_fixed = (sh_img.astype(np.float32) / 160)[..., None]
teal = alpha & (H_ >= 70) & (H_ <= 100) & (S_ > 0.25) & (yy > 330)
def kit(name, base, stripes=None, shorts=None, trim=None, crest=None, crest_box=(470, 575, 100)):
    out = pt.copy().astype(np.float32)
    m = red | logos
    col = np.broadcast_to(np.array(base, np.float32), out.shape).copy()
    if stripes is not None:
        band = ((xx - 368) // 46) % 2 == 0
        col[band] = stripes
    if shorts is not None:
        col[yy > 1150] = shorts
    sh = shade_fixed
    out[m] = np.clip(col * sh, 0, 255)[m]
    if trim is not None:
        tv = np.clip(V_ / np.median(V_[teal]), 0.5, 1.3)[..., None]
        out[teal] = np.clip(np.array(trim, np.float32) * tv, 0, 255)[teal]
    o = out.astype(np.uint8)
    if crest is not None:
        c = cv2.imread(O + crest, cv2.IMREAD_UNCHANGED)
        x0, y0, sz = crest_box; ch = int(sz * c.shape[0] / c.shape[1])
        c = cv2.resize(c, (sz, ch), interpolation=cv2.INTER_AREA)
        reg = o[y0:y0 + ch, x0:x0 + sz]
        if c.shape[2] == 4:
            a = c[..., 3:] / 255.; reg[:] = (c[..., :3] * a + reg * (1 - a)).astype(np.uint8)
        else: reg[:] = c
    save(name, np.dstack([o, ptc[..., 3]]))
kit('cr7_real.png', (238, 238, 240), shorts=(238, 238, 240), trim=(40, 160, 215))
kit('cr7_juve.png', (245, 245, 245), stripes=(30, 30, 32), shorts=(30, 30, 32), trim=(30, 30, 32))
kit('cr7_manutd.png', (30, 20, 200), shorts=(250, 250, 250), trim=(245, 245, 245))
kit('cr7_nassr.png', (30, 205, 250), shorts=(110, 40, 20), trim=(110, 40, 20))

# --- escudo do Real Madrid: só o círculo e a coroa (sem o fundo do pôster) ---
rm = cv2.imread(O + 'escudo_rm.png'); h, w = rm.shape[:2]
hs = cv2.cvtColor(rm, cv2.COLOR_BGR2HSV)
m = np.zeros((h, w), np.uint8)
cv2.ellipse(m, (50, 140), (47, 60), 0, 0, 360, 255, -1)
crown = (hs[..., 0] >= 8) & (hs[..., 0] <= 35) & (hs[..., 1] > 90) | ((hs[..., 0] >= 165) & (hs[..., 1] > 120))
crown[100:] = False; crown[:8] = False
crown = cv2.morphologyEx(crown.astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
save('escudo_rm.png', np.dstack([rm, m]))

# --- pixelado: escudos, estádios e o retrato da camisa de Portugal ---
def pixelate(name, out, wpx, k=24):
    im = cv2.imread(O + name, cv2.IMREAD_UNCHANGED)
    h, w = im.shape[:2]; hp = max(1, round(h * wpx / w))
    sm = cv2.resize(im, (wpx, hp), interpolation=cv2.INTER_AREA)
    rgb = sm[..., :3].reshape(-1, 3).astype(np.float32)
    _, lab, cen = cv2.kmeans(rgb, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5), 3, cv2.KMEANS_PP_CENTERS)
    q = cen[lab.flatten()].reshape(hp, wpx, 3).astype(np.uint8)
    if sm.shape[2] == 4: q = np.dstack([q, np.where(sm[..., 3] > 128, 255, 0).astype(np.uint8)])
    save(out, cv2.resize(q, (wpx * 8, hp * 8), interpolation=cv2.INTER_NEAREST))
pixelate('escudo_rm.png', 'px_escudo_rm.png', 48, 12)
pixelate('escudo_nassr.png', 'px_escudo_nassr.png', 64, 6)
pixelate('bernabeu.png', 'px_bernabeu.png', 180, 32)
e3 = cv2.imread(O + 'estadio3d.png'); hs3 = cv2.cvtColor(e3, cv2.COLOR_BGR2HSV)
light = ((hs3[..., 1] < 30) & (hs3[..., 2] > 180)).astype(np.uint8)
n, lab = cv2.connectedComponents(light)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bgm = np.isin(lab, list(edge))
save('estadio3d.png', np.dstack([e3, np.where(bgm, 0, 255).astype(np.uint8)]))
pixelate('estadio3d.png', 'px_estadio.png', 180, 24)
c = cv2.imread(R + 'cr7_portugal.jpg')[565:685, 460:580]
cv2.imwrite(O + 'escudo_pt.png', c)
