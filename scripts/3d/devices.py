"""Celulares, monitores e notebooks de brinquedo com a tela de verdade de cada projeto.

python devices.py <pasta das telas> <pasta de saída> <largura> <amostras> [nomes...]
"""
import os
import sys

from kit import *  # noqa: F403

PI = math.pi


def _picture(path, glow=1.06):
    m = bpy.data.materials.new('tela')
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(path)
    img.extension = 'EXTEND'
    uv = nt.nodes.new('ShaderNodeUVMap')
    uv.uv_map = 'tela'
    nt.links.new(uv.outputs['UV'], img.inputs['Vector'])
    nt.links.new(img.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = glow
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Roughness'].default_value = .12
    b.inputs['Specular IOR Level'].default_value = .25
    return m, img.image.size[0] / img.image.size[1]


def screen(path, w, h, r, y):
    """Tela de cantos redondos virada para -Y. A imagem cobre tudo, cortando o que sobra."""
    m, aspect = _picture(path)
    pts = rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], r, 8)
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, z)) for x, z in pts])
    uv = bm.loops.layers.uv.new('tela')
    su, sv = (1, aspect / (w / h)) if w / h > aspect else ((w / h) / aspect, 1)
    for loop in f.loops:
        u, v = loop.vert.co.x / w, loop.vert.co.z / h
        loop[uv].uv = (.5 + u * su, 1 - (.5 - v) * sv)
    f.normal_update()
    if f.normal.y > 0:
        f.normal_flip()
    me = bpy.data.meshes.new('tela')
    bm.to_mesh(me)
    bm.free()
    return _obj_plain(me, m)


def _obj_plain(me, m):
    o = bpy.data.objects.new('tela', me)
    bpy.context.collection.objects.link(o)
    me.materials.append(m)
    return o


def phone(path, color, w=1.0, aspect=.5):
    h = w / aspect
    body = box((0, 0, 0), (w + .13, .17, h + .13), mat(color, .32, .55, .12), .082, seg=8)
    corner = extrude(rounded([(-w / 2 - .065, -h / 2 - .065), (w / 2 + .065, -h / 2 - .065), (w / 2 + .065, h / 2 + .065), (-w / 2 - .065, h / 2 + .065)], .19, 10),
                     .19, mat(color, .32, .55, .12), .07)
    bpy.data.objects.remove(body)
    s = screen(path, w, h, .13, -.0965)
    btn = box((w / 2 + .07, 0, h * .18), (.05, .07, .30), mat(color, .32, .55, .12), .02)
    return join([corner, s, btn])


def monitor(path, color, w=3.0, aspect=1.6):
    h = w / aspect
    c = mat(color, .34, .5, .12)
    frame = extrude(rounded([(-w / 2 - .10, -h / 2 - .10), (w / 2 + .10, -h / 2 - .10), (w / 2 + .10, h / 2 + .10), (-w / 2 - .10, h / 2 + .10)], .17, 10), .26, c, .09, (0, 0, h / 2 + .62))
    s = screen(path, w, h, .08, -.1315)
    s.location.z = h / 2 + .62
    neck = lathe([(.30, .05), (.22, .14), (.17, .40), (.17, .8), (0, .8)], c, (0, .14, 0))
    foot = puck((0, .10, .06), .62, .12, c, .055)
    foot.scale.y = .72
    return join([frame, s, neck, foot])


def laptop(path, color, w=2.9, aspect=1.6):
    h = w / aspect
    c = mat(color, .34, .5, .12)
    base = box((0, -.86, .07), (w + .22, 1.90, .14), c, .068, seg=8)
    keys = []
    k = mat('#ffffff', .45, .3, .1)
    for row in range(4):
        n = 12
        for i in range(n):
            keys.append(box((-w / 2 + .17 + i * (w - .34) / (n - 1), -.30 - row * .20, .145), (.17, .145, .05), k, .02, seg=2))
    pad = box((0, -1.38, .142), (.86, .50, .012), mat('#ffffff', .4, .3, .1), .005)
    lid = extrude(rounded([(-w / 2 - .11, 0), (w / 2 + .11, 0), (w / 2 + .11, h + .24), (-w / 2 - .11, h + .24)], .16, 10), .13, c, .05)
    s = screen(path, w, h, .06, -.0665)
    s.location.z = h / 2 + .13
    top = join([lid, s])
    top.rotation_euler = (-.20, 0, 0)
    top.location = (0, .06, .10)
    return join([base, *keys, pad, top])


def place(o, loc, turn=0.0, lean=0.0, roll=0.0):
    o.rotation_euler = (lean, roll, turn)
    o.location = loc
    return o


def phones(paths, color, aspect=.5, w=1.12):
    """Um, dois ou três celulares em leque."""
    h = (w / aspect + .13) / 2
    n = len(paths)
    out = []
    spots = {1: [(0, 0, 0, 0)], 2: [(-.72, .18, .20, -.07), (.72, -.10, -.20, .07)],
             3: [(-1.30, .42, .30, -.09), (0, -.25, 0, 0), (1.30, .42, -.30, .09)]}[n]
    for p, (x, y, turn, roll) in zip(paths, spots):
        out.append(place(phone(p, color, w, aspect), (x, y, h + .02 + abs(roll) * .55), turn, -.06, roll))
    return out


# nome: (o que montar, a câmera)
def build(name, t):
    p = lambda n: os.path.join(t, n + '.webp')  # noqa: E731
    wide = ((.0, -15.0, 3.6), (0, 0, 1.22), 116)
    if name.startswith('comandou'):
        return [place(monitor(p(name), '#ff9a4d', 3.2, 1.6), (0, 0, 0), .20)], wide
    if name == 'meuplanejai':
        return [place(monitor(p('meuplanejai'), '#8b5cf6', 4.0, 2.54), (0, 0, 0), .16)], wide
    if name == 'tekvosoft-chat':
        return [place(laptop(p('tekvosoft'), '#35c97c', 3.0, 1.68), (0, .5, 0), -.20)], wide
    if name == 'manutencao-ativos':
        return [place(laptop(p('ativos'), '#5b9bff', 3.0, 1.71), (0, .5, 0), .20)], wide
    if name == 'meta-bot':
        return [place(monitor(p('metabot'), '#7c6cff', 3.2, 1.6), (0, 0, 0), -.18)], wide
    if name == 'postop':
        return phones([p('postop1'), p('postop3'), p('postop2')], '#ff6b6f', .5625, 1.25), wide
    if name == 'winmac':
        return [place(monitor(p('winmac'), '#6fb4ff', 3.0, 1.55), (0, 0, 0), .18)], wide
    if name == 'netpet':
        return phones([p('netpet0'), p('netpet1'), p('netpet2')], '#e9a14c', .46), wide
    if name == 'memora':
        return phones([p('memora0'), p('memora1')], '#2f2b38', .463, 1.14), wide
    if name == 'casa-43':
        return [place(monitor(p('casa'), '#ff9b73', 3.35, 1.77), (0, 0, 0), -.18)], wide
    if name == 'bubu':
        return phones([p('bubu0'), p('bubu1'), p('bubu2')], '#ff86b8', .587, 1.28), wide
    if name == 'openwii':
        return [place(monitor(p('wii'), '#f4f6ff', 3.2, 1.6), (0, 0, 0), .18)], wide
    if name == 'flappy-bird-ia':
        return phones([p('flappy0'), p('flappy1'), p('flappy2')], '#35c3b4', .625, 1.30), wide
    if name == 'encontro-com-deus':
        return [place(laptop(p('encontro'), '#a78bfa', 3.05, 1.8), (0, .5, 0), .18)], wide
    if name == 'bci-on1':
        return [place(laptop(p('bci'), '#d58a55', 3.05, 1.8), (0, .5, 0), -.18)], wide
    raise KeyError(name)


if __name__ == '__main__':
    src, out, width, samples, *names = sys.argv[1:]
    for name in names:
        reset()
        parts, (loc, target, lens) = build(name, src)
        studio(1.5, (0, 0, 1.3))
        ground(True)
        frame(camera(loc, target, lens), parts, .72)
        render(f'{out}/{name}.png', int(width), int(int(width) * .72), int(samples))
        print('ok', name, flush=True)
