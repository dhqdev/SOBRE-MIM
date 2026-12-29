"""python pack.py <tipo> <pasta com os PNGs>: recorta, suaviza a sombra e grava em public/media/3d.

tipo: bonecos, telas ou trajetoria
"""
import glob
import os
import sys

import numpy as np
from PIL import Image

kind, src = sys.argv[1:]
dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/media/3d', kind)
os.makedirs(dest, exist_ok=True)
SIZE = {'bonecos': (480, 480, 86), 'telas': (1080, 778, 84), 'trajetoria': (400, 400, 86)}[kind]


def fade(im):
    """A sombra no chão some antes de chegar na borda da imagem."""
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    edge = np.minimum.reduce([x / w, 1 - x / w, 1 - y / h])
    mask = np.clip(edge / .07, 0, 1) ** 1.5
    dark = a[..., :3].max(axis=2) < 40
    soft = dark & (a[..., 3] < 235)
    a[..., 3] = np.where(soft, a[..., 3] * mask * .62, a[..., 3])
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')


def square(im, margin=.02):
    """Recorta no contorno e centraliza em um quadrado, para todos ficarem do mesmo tamanho."""
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    s = round(max(im.size) * (1 + margin * 2))
    out = Image.new('RGBA', (s, s))
    out.paste(im, ((s - im.width) // 2, s - im.height - round(s * margin)))
    return out


for path in sorted(glob.glob(f'{src}/*.png')):
    im = Image.open(path).convert('RGBA')
    im = fade(im) if kind == 'telas' else square(im)
    name = os.path.splitext(os.path.basename(path))[0]
    out = f'{dest}/{name}.webp'
    im.resize(SIZE[:2], Image.LANCZOS).save(out, quality=SIZE[2], method=6, alpha_quality=90)
    print(name, os.path.getsize(out) // 1024, 'kB')
