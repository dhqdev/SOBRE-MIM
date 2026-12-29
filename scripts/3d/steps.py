"""Os objetos da trajetória. python steps.py <pasta> <tamanho> <amostras> [nomes...]"""
import sys

from kit import *  # noqa: F403

PI = math.pi


def agentes():
    """Pós em agentes de IA: um chip com rosto e dois agentes em órbita."""
    violet = mat('#7c4dff', .32, .6, .15)
    gold = mat('#ffc233', .25, .7, .05)
    chip = box((0, 0, 1.05), (1.35, .50, 1.35), violet, .20, seg=8)
    plate = box((0, -.22, 1.05), (.98, .16, .98), mat('#efe9ff', .35, .5, .2), .075)
    pins = []
    for i in (-.36, 0, .36):
        for s in (-1, 1):
            pins += [box((i, 0, 1.05 + s * .74), (.13, .16, .26), gold, .05), box((s * .74, 0, 1.05 + i), (.26, .16, .13), gold, .05)]
    face = [eye((x, -.31, 1.12), .11) for x in (-.22, .22)] + [smile((0, -.315, .90), .12, .026), cheek((-.36, -.30, .90), .08), cheek((.36, -.30, .90), .08)]
    orbit = ring((0, 0, 1.05), 1.28, .026, mat('#c9b5ff', .4, .4, .1), (.55, .30, 0))
    m = Matrix.Rotation(.30, 4, 'Y') @ Matrix.Rotation(.55, 4, 'X')
    minis = []
    for a, c in ((-.55, '#ff7ab8'), (2.75, '#35d0c0')):
        p = m @ Vector((1.28 * math.cos(a), 1.28 * math.sin(a), 0)) + Vector((0, 0, 1.05))
        minis += [ball(p, .24, mat(c, .3, .6, .2)), eye((p.x - .07, p.y - .22, p.z + .03), .038), eye((p.x + .07, p.y - .22, p.z + .03), .038)]
    return [chip, plate, *pins, *face, orbit, *minis]


def financeiro():
    """GRV, módulo financeiro: calculadora e moedas."""
    body = box((-.22, 0, 1.02), (1.32, .36, 1.86), mat('#4f8df7', .34, .5, .15), .16, seg=8)
    disp = box((-.22, -.16, 1.52), (1.02, .10, .52), mat('#dff3ff', .2, .8, .1), .045)
    face = [eye((x - .22, -.21, 1.56), .075) for x in (-.22, .22)] + [smile((-.22, -.215, 1.42), .09, .02)]
    keys = []
    for r in range(3):
        for c in range(3):
            col = '#ffb23e' if c == 2 else '#ffffff'
            keys.append(box((-.58 + c * .36, -.18, 1.02 - r * .33), (.26, .14, .23), mat(col, .4, .4, .15), .06))
    gold = mat('#ffc233', .25, .65, .08)
    edge = mat('#f0a010', .3, .5, .08)
    coins = []
    for x, y, n in ((.78, -.36, 4), (1.18, .05, 7)):
        for i in range(n):
            coins += [puck((x + (i % 2) * .03, y, .08 + i * .155), .34, .14, gold, .045), puck((x + (i % 2) * .03, y, .155 + i * .155), .25, .012, edge, .005)]
    return [body, disp, *face, *keys, *coins]


def codigo():
    """Desenvolvedor: a janela de código."""
    win = box((0, 0, 1.0), (2.05, .32, 1.5), mat('#2b2542', .34, .5, .05), .16, seg=8)
    bar = box((0, -.10, 1.60), (1.86, .20, .22), mat('#6d3df0', .35, .5, .1), .09)
    dots = [ball((-.76 + i * .17, -.21, 1.60), .052, mat(c, .3, .5, .1)) for i, c in enumerate(('#ff6b6b', '#ffc233', '#4bd18a'))]
    lines = []
    for z, x, w, c in ((1.30, -.55, .5, '#ff8fb8'), (1.30, .12, .66, '#c9b5ff'), (1.08, -.32, .62, '#5fd8ff'), (1.08, .36, .46, '#ffd36b'),
                       (.86, -.20, .86, '#4bd18a'), (.64, -.42, .42, '#c9b5ff'), (.64, .10, .42, '#ff8fb8'), (.44, -.58, .42, '#5fd8ff')):
        lines.append(box((x, -.17, z), (w, .09, .11), mat(c, .4, .3, .1), .044))
    tag = mat('#ff9a4d', .3, .6, .15)
    a = tube([(-.10, 0, .30), (-.38, 0, 0), (-.10, 0, -.30)], .085, tag)
    b = tube([(.32, 0, .30), (.60, 0, 0), (.32, 0, -.30)], .085, tag)
    s = tube([(.20, 0, .36), (.02, 0, -.36)], .085, tag)
    for t in (a, b, s):
        t.location = (.86, -.52, .52)
    return [win, bar, *dots, *lines, a, b, s]


def servidor():
    """Infraestrutura: o rack."""
    dark = mat('#39425e', .36, .5, .05)
    parts = [box((0, 0, 1.02), (1.36, .92, 1.96), mat('#5b6bff', .35, .5, .12), .16, seg=8)]
    for i in range(3):
        z = .46 + i * .55
        parts.append(box((0, -.42, z), (1.10, .16, .43), dark, .07))
        if i < 2:
            for j, c in enumerate(('#4bffb0', '#4bffb0', '#ffc233')):
                parts.append(ball((-.40 + j * .15, -.51, z), .045, mat(c, .3, .3, 0, glow=1.6), detail=3))
            parts += [box((.24, -.50, z + d), (.42, .05, .05), mat('#8fa0d8', .4, .3, 0), .02) for d in (-.08, .06)]
        else:
            white = mat('#8ffcff', .4, 0, 0, glow=2)
            parts += [ball((x, -.505, z + .03), (.06, .02, .09), white) for x in (-.20, .20)] + [smile((0, -.51, z - .07), .10, .02, white)]
    cable = mat('#ff9a4d', .4, .5, .1)
    parts += [tube([(.66, 0, .5), (1.0, -.1, .45), (1.05, -.5, .12), (1.35, -.7, .08)], .055, cable), box((1.45, -.76, .10), (.28, .18, .17), cable, .05, (0, 0, -.5))]
    return parts


def formatura():
    """Ciência da Computação: o capelo sobre os livros."""
    navy = mat('#4a37a8', .42, .35, .1)
    gold = mat('#ffc233', .25, .65, .08)
    paper = mat('#fff8ea', .6, .1, .2)
    parts = []
    for z, w, c, r in ((.17, 1.75, '#ff7a6b', .10), (.50, 1.58, '#35c3b4', -.14)):
        m = mat(c, .4, .4, .15)
        book = join([box((0, 0, .135), (w, 1.18, .06), m, .028), box((0, 0, -.135), (w, 1.18, .06), m, .028), box((-w / 2 + .03, 0, 0), (.08, 1.18, .33), m, .035),
                     box((.02, 0, 0), (w - .14, 1.08, .23), paper, .03)])
        parts.append(place(book, (0, 0, z), r))
    parts.append(lathe([(0, 0), (.58, 0), (.62, .05), (.60, .46), (0, .50)], navy, (0, 0, .68)))
    board = box((0, 0, 1.22), (1.62, 1.62, .11), navy, .045, (0, 0, PI / 4))
    face = [eye((x, -.60, .94), .085) for x in (-.18, .18)] + [smile((0, -.625, .82), .09, .02, gold)]
    parts += [board, *face, ball((0, 0, 1.30), (.09, .09, .05), gold),
              tube([(0, 0, 1.31), (.45, -.32, 1.30), (.80, -.42, 1.22), (.86, -.46, .92)], .03, gold), lathe([(0, .16), (.055, .12), (.095, -.20), (0, -.20)], gold, (.86, -.46, .80))]
    return parts


def place(o, loc, turn):
    o.rotation_euler = (0, 0, turn)
    o.location = loc
    return o


ALL = {'agentes': agentes, 'financeiro': financeiro, 'codigo': codigo, 'servidor': servidor, 'formatura': formatura}

if __name__ == '__main__':
    out, size, samples, *names = sys.argv[1:]
    for name in names or ALL:
        reset()
        ALL[name]()
        studio(1.0, (0, 0, 1.0))
        camera((2.6, -8.8, 3.6), (.08, 0, 1.02), 82)
        render(f'{out}/{name}.png', int(size), int(size), int(samples))
        print('ok', name, flush=True)
