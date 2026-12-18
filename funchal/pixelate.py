# Converte o clipe de Funchal em pixel art preservando câmera e composição: reduz, achata cores,
# limita a uma paleta fixa (k-means global), dither ordenado e contornos em blocos.
import cv2, numpy as np, glob, sys
W, H, K = 180, 320, 32
files = sorted(glob.glob('out/src_*.png'))
small = []
for f in files:
    im = cv2.imread(f)
    im = cv2.pyrMeanShiftFiltering(im, 6, 22)
    small.append(cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32))
n = len(small)
# suavização temporal curta contra cintilação
sm = [(0.25 * small[max(i-1, 0)] + 0.5 * small[i] + 0.25 * small[min(i+1, n-1)]) for i in range(n)]
def grade(a):
    hsv = cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] *= 0.95
    o = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    o = 255 * (o / 255) ** 0.82; o = (o - 128) * 1.05 + 130
    return np.clip(o, 0, 255)
gr = [grade(a) for a in sm]
samples = np.concatenate([gr[i].reshape(-1, 3) for i in range(0, n, 12)]).astype(np.float32)
_, _, cen = cv2.kmeans(samples, K, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5), 3, cv2.KMEANS_PP_CENTERS)
# garante um preto-azulado para contornos e sombras
pal = np.vstack([cen, [[34, 24, 20]]]).astype(np.float32)
bayer = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) / 16 - 0.5)
B = np.tile(bayer, (H // 4 + 1, W // 4 + 1))[:H, :W, None]
for i, a in enumerate(gr):
    g = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)
    edge = (np.hypot(gx, gy) > 95)[..., None]
    a2 = np.where(edge, a * 0.72, a) + B * 14
    d = ((a2.reshape(-1, 1, 3) - pal[None]) ** 2).sum(-1)
    q = pal[d.argmin(1)].reshape(H, W, 3).astype(np.uint8)
    cv2.imwrite(f'out/px_{i+1:03d}.png', cv2.resize(q, (1080, 1920), interpolation=cv2.INTER_NEAREST))
print('ok', n)
