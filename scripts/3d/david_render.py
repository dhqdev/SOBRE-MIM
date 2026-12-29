"""python david_render.py <arquivo> <largura> <altura> <amostras> [visao]"""
import sys

import david
import kit

out, w, h, n = sys.argv[1:5]
view = sys.argv[5] if len(sys.argv) > 5 else 'mesa'
kit.reset()
parts = david.scene()
kit.studio(1.5, (0, .5, 1.2))
if view == 'rosto':
    kit.camera((1.0, -9, 3.0), (0, 1.0, 2.0), 100)
elif view == 'frente':
    kit.camera((.2, -11, 2.0), (0, 1.0, 1.75), 100)
else:
    kit.frame(kit.camera((1.4, -13, 3.6), (0, .3, .85)), parts, int(h) / int(w), .03, .03, .03)
kit.render(out, int(w), int(h), int(n))
