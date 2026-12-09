"""Gera tools/r3d/tex/terreno.png: alturas do terreno facetado nos vértices de uma malha de 3 m (16 bits: R = byte alto,
G = byte baixo, h em [-8, 24] m; B = densidade da floresta). Eixos do 3D: x = leste, z = sul (z = -y da planta), y = altura.
Rio a oeste (leito -3,2 m, água em -1 m no shader), monte do castelo (pátio plano em 1 m dentro do fosso, que o shader
cava), colinas suaves, subida para as montanhas ao norte e um degrau sob o mirante do apresentador.
Uso: python3 tools/terreno.py"""
import os
import numpy as np
from PIL import Image

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CELL, X0, Z0, N = 3.0, -312.0, -330.0, 208     # vértice (i, j) = (X0 + 3 i, Z0 + 3 j)
G0 = 1.0
RIO = np.array([(-52, -260), (-58, -140), (-74, -95), (-82, -45), (-80, 5), (-74, 50), (-84, 100), (-100, 150), (-116, 260)], float)

i, j = np.meshgrid(np.arange(N), np.arange(N), indexing='xy')
x = X0 + CELL * i; z = Z0 + CELL * j


def seg_dist(px, pz, a, b):
    ab = b - a; t = np.clip(((px - a[0]) * ab[0] + (pz - a[1]) * ab[1]) / (ab @ ab), 0, 1)
    return np.hypot(px - (a[0] + t * ab[0]), pz - (a[1] + t * ab[1]))


def sm(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


rng = np.random.default_rng(3)
# ruído suave (soma de senos) + variação por vértice para facetas visíveis
h = 0.55 * np.sin(x * 0.031 + 1.3) * np.sin(z * 0.027 + 0.4) + 0.35 * np.sin(x * 0.067 - z * 0.041 + 2.0)
h += 0.25 * (rng.random(h.shape) - 0.5)
h += 2.2 * sm(60, 160, x) * sm(-40, 120, z)                     # leste/sudeste um pouco mais alto (floresta)
h += 9.0 * sm(-112, -175, z) + 4.0 * sm(-150, -230, z) * np.sin(x * 0.05) ** 2   # sopé das montanhas ao norte
h += 2.5 * sm(-120, -240, x)                                     # margem oeste além do rio
# monte do castelo: platô em G0 até 41 m (o fosso é cavado no shader), descendo até ~0,3 m em 62 m
r = np.maximum(np.abs(x), np.abs(z)); rr = np.hypot(x, z)
mound = G0 - (G0 - 0.3) * sm(48, 66, np.maximum(r, rr * 0.92))
k = sm(70, 46, np.maximum(r, rr * 0.92))
h = h * (1 - k) + mound * k
h = np.where(r < 49, G0, h)
# degrau sob o mirante (o morro de pedra é um SDF à parte)
dk = np.hypot(x + 55, z - 79); h += 1.2 * sm(16, 6, dk)
# rio: leito -3,2 com margens de 5 m
d = np.full(h.shape, 1e9)
for a, b in zip(RIO[:-1], RIO[1:]): d = np.minimum(d, seg_dist(x, z, a, b))
bed = -3.2
h = np.where(d < 13, np.minimum(h, bed + (h - bed) * sm(6.5, 13, d)), h)
h = np.clip(h, -8, 24)
v = np.clip(np.round((h + 8.0) / 32.0 * 65535), 0, 65535).astype(np.uint32)
# densidade da floresta (canal B, 0..1 -> 0..255), lida pelo shader no centro de cada célula de árvore
ROAD = np.array([(0, 47), (3, 85), (14, 120), (24, 150), (42, 300)], float)
rd = np.full(h.shape, 1e9)
for a, b in zip(ROAD[:-1], ROAD[1:]): rd = np.minimum(rd, seg_dist(x, z, a, b))
dens = np.maximum(np.maximum(sm(62, 80, x) * sm(-110, -80, z), sm(36, 52, x) * sm(60, 76, z)) * 0.72, 0.05)
off = (np.maximum(np.abs(x), np.abs(z)) < 64) | (np.hypot(x + 55, z - 79) < 26) | (np.hypot(x - 86, z - 90) < 15) | (rd < 9)
off |= (x < -66) & (x > -100) & (z > -120) & (z < 160)
dens = np.where(off, 0.0, dens)
img = np.zeros((N, N, 4), np.uint8); img[..., 0] = v >> 8; img[..., 1] = v & 255; img[..., 2] = np.round(dens * 255).astype(np.uint8); img[..., 3] = 255
os.makedirs(os.path.join(H, 'tools', 'r3d', 'tex'), exist_ok=True)
Image.fromarray(img, 'RGBA').save(os.path.join(H, 'tools', 'r3d', 'tex', 'terreno.png'))
# as mesmas alturas (já quantizadas) para o estado em JS pôr os figurantes no chão
import json
hq = v.astype(np.float64) / 65535 * 32.0 - 8.0
json.dump({'X0': X0, 'Z0': Z0, 'CELL': CELL, 'N': N, 'h': [round(float(a), 3) for a in hq.ravel()]},
          open(os.path.join(H, 'tools', 'r3d', 'tex', 'terreno_h.json'), 'w'), separators=(',', ':'))
print('ok', round(float(h.min()), 2), round(float(h.max()), 2))
