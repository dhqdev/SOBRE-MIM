"""python toys_render.py <pasta> <tamanho> <amostras> [nomes...]: uma imagem transparente por personagem."""
import sys

import kit
import toys

out, size, samples, *names = sys.argv[1:]
for name in names or toys.ALL:
    kit.reset()
    parts = toys.ALL[name]()
    kit.studio(1.0, (0, 0, 1.0))
    kit.camera((1.5, -9.2, 2.9), (0.08, 0, 1.18), 82)
    kit.render(f'{out}/{name}.png', int(size), int(size), int(samples))
    print('ok', name, sum(len(p.data.polygons) for p in parts), flush=True)
