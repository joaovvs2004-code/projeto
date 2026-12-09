"""Gera tools/r3d/tex/terreno.png: alturas do terreno facetado (ilhas da lagoa) nos vértices da malha de 1 m,
com 16 bits (R = byte alto, G = byte baixo) para h em [-2, 2]. Mesmo cálculo de islandH() do shader veneza.glsl."""
import numpy as np
from PIL import Image

f32 = np.float32
ISL = [(0.0, -0.5, 9.0, 7.5), (-5.5, -11.0, 3.2, 2.6), (4.6, -16.0, 3.6, 3.0), (-2.0, -25.0, 4.6, 3.0),
       (6.5, -33.0, 3.0, 2.5), (-6.5, -40.0, 3.5, 3.0), (2.5, -49.0, 4.2, 3.2)]
ITOP = [0.25, 0.24, 0.22, 0.24, 0.22, 0.24, 0.22]
X0, Z0, N = -48, -116, 128   # texel (i, j) = vértice (X0 + i, Z0 + j)


def fract(v):
    return v - np.floor(v)


def hash12(x, y):
    p3 = fract(np.stack([x, y, x], -1).astype(f32) * f32(.1031))
    d = (p3 * (p3[..., [1, 2, 0]] + f32(33.33))).sum(-1)
    p3 = p3 + d[..., None]
    return fract((p3[..., 0] + p3[..., 1]) * p3[..., 2])


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


i, j = np.meshgrid(np.arange(N), np.arange(N), indexing='xy')
x = (X0 + i).astype(f32); z = (Z0 + j).astype(f32)
h = -1.0 + 0.14 * (hash12(x * 0.37 + 3.1, z * 0.37 + 3.1) - 0.5)
var = 0.05 * hash12(x * 1.3, z * 1.3)
for k, (cx, cz, rx, rz) in enumerate(ISL):
    s = np.hypot((x - cx) / rx, (z - cz) / rz)
    top = 0.25 if k == 0 else ITOP[k] + var
    hk = top + (-1.25 - top) * smooth(0.78, 1.02, s)
    h = np.where(s * s > 1.1, h, np.maximum(h, hk))
v = np.clip(np.round((h + 2.0) / 4.0 * 65535), 0, 65535).astype(np.uint32)
img = np.zeros((N, N, 4), np.uint8)
img[..., 0] = v >> 8; img[..., 1] = v & 255; img[..., 3] = 255
Image.fromarray(img, 'RGBA').save('r3d/tex/terreno.png')
print('ok', h.min(), h.max())
