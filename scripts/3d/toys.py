"""Os personagens dos projetos. Cada função monta um, em cima do chão, com uns 2 m de altura."""
import random

from kit import *  # noqa: F403

PI = math.pi


def burger():
    """Comandou"""
    bun = mat('#e79a45', 0.42, 0.35, 0.2)
    bottom = puck((0, 0, .27), .98, .46, bun, .22)
    patty = puck((0, 0, .60), 1.04, .30, mat('#6b3621', 0.6, 0.2, 0.05), .14)

    cheese = box((0, 0, 0), (1.72, 1.72, .07), mat('#ffc233', 0.35, 0.4, 0.25), .03)
    bpy.context.view_layer.objects.active = cheese
    sub = cheese.modifiers.new('s', 'SUBSURF')
    sub.subdivision_type = 'SIMPLE'
    sub.levels = 4
    apply([cheese])
    for v in cheese.data.vertices:
        d = max(0, math.hypot(v.co.x, v.co.y) - .98)
        v.co.z -= 1.5 * d ** 1.35
        s = 1 - .22 * d
        v.co.x *= s
        v.co.y *= s
    cheese.data.transform(Matrix.Rotation(PI / 4 + .12, 4, 'Z'))
    cheese.location.z = .80

    def leaf(d):
        a = math.atan2(d.y, d.x)
        r = 1.02 + .07 * math.sin(a * 9) + .03 * math.sin(a * 5 + 1)
        k = math.hypot(d.x, d.y)
        return (d.x * r, d.y * r, d.z * .09 + .07 * math.sin(a * 13) * k ** 4)
    lettuce = shape(leaf, mat('#6cc24a', 0.5, 0.2, 0.3), (0, 0, .90), detail=6)
    tomato = puck((0, 0, 1.0), .93, .14, mat('#ef4b3f', 0.3, 0.6, 0.2), .07)

    def dome(d):
        z = d.z if d.z > 0 else d.z * .22
        return (d.x * 1.03, d.y * 1.03, z * .92)
    top = shape(dome, bun, (0, 0, 1.24), detail=5)
    seeds = []
    rnd = random.Random(4)
    cream = mat('#fff0cf', 0.5, 0.2, 0.2)
    for i in range(26):
        a = i * 2.399
        t = .12 + .62 * math.sqrt((i + .5) / 26)
        d = Vector((math.sin(t * 1.5) * math.cos(a), math.sin(t * 1.5) * math.sin(a), math.cos(t * 1.5)))
        if d.y < -.35 and d.z < .72:
            continue
        p = dome(d)
        n = Vector((d.x, d.y, d.z * 1.1)).normalized()
        o = ball((0, 0, 0), (.036, .062, .022), cream, detail=2)
        q = n.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rnd.random() * 6, 4, 'Z')
        o.data.transform(q)
        o.location = (p[0], p[1], p[2] + 1.24)
        seeds.append(o)
    look = eyes([([eye((x, -.93, 1.50), .125, yaw=x * .55)], (x, -.93, 1.50)) for x in (-.33, .33)], 'head')
    face = [smile((0, -1.0, 1.36), .13, .026, bow=.02), cheek((-.60, -.80, 1.36), .13, '#ff8a70', -.62),
             cheek((.60, -.80, 1.36), .13, '#ff8a70', .62)]
    return [bottom, patty, cheese, lettuce, tomato, part([top, *seeds, *face], 'head', (0, 0, 1.10)), *look]


def _squircle(d, n=2.7):
    k = (abs(d.x) ** n + abs(d.y) ** n + abs(d.z) ** n) ** (-1 / n)
    return d * k


def planejai():
    """MeuPlanejai: o mascote branco do app, com uma moeda e o sininho do lembrete."""
    body = shape(lambda d: tuple(c * s for c, s in zip(_squircle(d), (1.0, .68, .78))), mat('#f7f4ff', 0.28, 0.7, 0.25),
                 (0, 0, 1.05))
    pair = [ball((x, -.655, .98), (.125, .05, .125), mat(INK, .15, 1, 0)) for x in (-.36, .36)]
    glint = [ball((x - .04, -.70, 1.03), (.036, .018, .036), mat('#ffffff', .3, 0, 0, glow=.9), detail=3) for x in (-.36, .36)]
    look = eyes([([e, g], (x, -.655, .98)) for e, g, x in zip(pair, glint, (-.36, .36))])
    mouth = smile((0, -.69, .82), .10, .024)
    cheeks = [cheek((x, -.60, .80), .11, '#ffa8d4', x * .35) for x in (-.66, .66)]
    gold = mat('#ffc02e', 0.25, 0.6, 0.1)
    coin = join([puck((0, 0, 0), .42, .13, gold, .05, (PI / 2, 0, 0)), ring((0, -.06, 0), .35, .03, mat('#f29f05', .3, .5, .1), (PI / 2, 0, 0)),
                 text('$', .52, .05, mat('#e08900', .3, .5, .1), (0, -.08, 0))])
    coin.rotation_euler = (.0, -.18, -.35)
    coin.location = (.98, -.55, .42)
    purple = mat('#7c4dff', 0.3, 0.7, 0.2)
    bell = join([lathe([(0, .62), (.07, .62), (.12, .56), (.25, .48), (.32, .30), (.35, .08), (.46, -.02), (.44, -.08), (0, -.08)], purple),
                 ball((0, 0, -.13), .11, gold), ring((0, 0, .66), .07, .03, purple, (PI / 2, 0, 0))])
    bell.scale = (.78,) * 3
    bell.rotation_euler = (.1, -.38, 0)
    bell.location = (-.98, -.2, 1.72)
    feet = [ball((x, -.08, .2), (.24, .3, .2), purple) for x in (-.38, .38)]
    return [body, *look, mouth, *cheeks, part([coin], 'coin', (.98, -.55, .42)), part([bell], 'bell', (-1.16, -.2, 2.2)), *feet]


def _bubble(w, h, d, material, loc, tail=1):
    b = shape(lambda v: tuple(c * s for c, s in zip(_squircle(v, 3.0), (w, d, h))), material)
    t = tube([(tail * w * .45, 0, -h * .7), (tail * w * .72, 0, -h * 1.08), (tail * w * .98, 0, -h * 1.26)], .22, material, [1.25, .75, .12])
    o = melt([b, t], .035, 10, material)
    o.location = loc
    return o


def chat():
    """Tekvosoft Chat: um balão de conversa atendente."""
    green = mat('#2fc272', 0.35, 0.5, 0.2)
    main = _bubble(1.02, .78, .5, green, (0, 0, 1.12), -1)
    back = _bubble(.62, .46, .3, mat('#ffffff', 0.35, 0.5, 0.25), (.92, .5, 1.98), 1)
    dots = [ball((.92 + x, .19, 2.0), .075, mat('#2fc272', .4, .3, 0)) for x in (-.24, 0, .24)]
    look = eyes([([eye((x, -.49, 1.20), .12, yaw=x * .25)], (x, -.49, 1.20)) for x in (-.32, .32)])
    dots = [part([o], f'dot_{i}', (.92 + x, .19, 2.0), 'balloon') for i, (o, x) in enumerate(zip(dots, (-.24, 0, .24)))]
    face = [smile((0, -.52, .98), .15, .028), cheek((-.62, -.44, .98), .12, '#8af0b4', -.3), cheek((.62, -.44, .98), .12, '#8af0b4', .3)]
    dark = mat('#2a2536', 0.35, 0.6, 0.05)
    arch = tube([(-1.04, 0, 1.2), (-.86, 0, 1.78), (0, 0, 2.06), (.86, 0, 1.78), (1.04, 0, 1.2)], .07, dark)
    cups = [ball((x, 0, 1.14), (.17, .27, .30), dark) for x in (-1.07, 1.07)]
    pads = [ball((x * 1.115, 0, 1.14), (.06, .17, .2), mat('#8b5cf6', .4, .4, .1)) for x in (-1.07, 1.07)]
    mic = [tube([(-1.08, -.1, .98), (-.98, -.5, .74), (-.6, -.66, .72)], .035, dark), ball((-.56, -.66, .72), (.12, .09, .09), dark)]
    return [main, part([back], 'balloon', (.55, .5, 1.6)), *dots, *look, *face, arch, *cups, *pads, *mic]


def gear():
    """Manutenção de Ativos: a engrenagem com a chave."""
    blue = mat('#3b82f6', 0.35, 0.5, 0.15)
    pts = []
    n = 8
    for i in range(n):
        a = 2 * PI * i / n
        for da, r in ((-.27, .80), (-.17, 1.04), (.17, 1.04), (.27, .80)):
            t = a + da + PI / 2 + PI / n
            pts.append((r * math.cos(t), r * math.sin(t)))
    body = extrude(rounded(pts, .12, 4), .52, blue, .10, (0, 0, 1.04))
    disc = puck((0, -.26, 1.04), .64, .12, mat('#dcebff', 0.35, 0.5, 0.2), .05, (PI / 2, 0, 0))
    look = eyes([([eye((x, -.33, 1.12), .10)], (x, -.33, 1.12)) for x in (-.23, .23)])
    face = [smile((0, -.34, .92), .12, .026), cheek((-.42, -.32, .92), .09), cheek((.42, -.32, .92), .09)]
    orange = mat('#ff8a3d', 0.32, 0.6, 0.12)
    jaw = []
    for i in range(33):
        a = math.radians(30 + 300 * i / 32)
        jaw.append((.36 * math.sin(a), .36 * math.cos(a)))
    head = rounded([*jaw, (-.16, .02), (0, -.07), (.16, .02)], .03, 2)
    wrench = join([extrude(head, .2, orange, .05, (0, 0, .92)), box((0, 0, .14), (.22, .16, 1.30), orange, .075),
                   puck((0, 0, -.52), .27, .2, orange, .07, (PI / 2, 0, 0)), puck((0, -.08, -.52), .12, .08, mat('#c65a12', .4, .4, .05), .02, (PI / 2, 0, 0))])
    wrench.rotation_euler = (0, .42, 0)
    wrench.location = (1.05, -.42, .78)
    feet = [ball((x, -.06, .14), (.2, .28, .14), blue) for x in (-.36, .30)]
    return [part([body], 'wheel', (0, 0, 1.04)), disc, *look, *face, part([wrench], 'wrench', (.84, -.42, .30)), *feet]


def robot():
    """Meta-Bot"""
    shell = mat('#6d5bff', 0.3, 0.7, 0.15)
    pale = mat('#ece8ff', 0.35, 0.5, 0.2)
    glass = mat('#141a33', 0.12, 1.0, 0)
    cyan = mat('#5ff2e6', 0.4, 0, 0, glow=2.2)
    head = box((0, 0, 1.52), (1.50, 1.06, 1.06), pale, .38, seg=10)
    screen = box((0, -.44, 1.52), (1.20, .26, .76), glass, .125, seg=8)
    look = eyes([([ball((x, -.575, 1.58), (.10, .03, .15), cyan)], (x, -.575, 1.58)) for x in (-.27, .27)], 'head')
    mouth = smile((0, -.58, 1.37), .12, .024, cyan)
    ears = [puck((x, 0, 1.52), .24, .18, shell, .07, (0, PI / 2, 0)) for x in (-.80, .80)]
    ant = [tube([(0, 0, 2.0), (0, 0, 2.28)], .04, shell), ball((0, 0, 2.36), .12, mat('#ff7ab8', .4, .3, 0, glow=.5))]
    body = shape(lambda d: (d.x * (.56 - .08 * d.z), d.y * .44, d.z * .50), shell, (0, 0, .62))
    belly = puck((0, -.40, .66), .2, .1, pale, .04, (PI / 2 - .1, 0, 0))
    arms = [tube([(s * .5, 0, .82), (s * .80, -.12, .62), (s * .84, -.34, .72)], .11, pale) for s in (-1, 1)]
    feet = [ball((x, -.06, .14), (.24, .32, .15), pale) for x in (-.28, .28)]
    bars = []
    for x, z, h, c in ((1.08, .34, .46, '#ff6b6b'), (1.36, .58, .66, '#35d08a'), (1.64, .92, .86, '#35d08a')):
        m = mat(c, .35, .5, .15)
        bars.append(part([box((x, .1, z), (.19, .19, h), m, .06), tube([(x, .1, z - h * .72), (x, .1, z + h * .72)], .022, m)], f'bar_{len(bars)}', (x, .1, z)))
    return [part([head, screen, mouth, *ears, *ant], 'head', (0, 0, 1.05)), *look, body, belly, part([arms[0]], 'arm', (-.5, 0, .82)), arms[1], *feet, *bars]


def clapper():
    """PostOp: a claquete."""
    coral = mat('#ff5a5f', 0.35, 0.5, 0.18)
    white = mat('#fff7f2', 0.4, 0.4, 0.2)
    dark = mat('#2b2233', 0.35, 0.5, 0.05)
    body = box((0, 0, .80), (1.9, .42, 1.28), coral, .17, seg=8)

    def bar(z, rot):
        parts = [box((.95, 0, 0), (1.92, .42, .30), dark, .08)]
        for i in range(4):
            x = .28 + i * .46
            parts.append(extrude([(x - .16, -.151), (x + .06, -.151), (x + .20, .151), (x - .02, .151)], .432, white, .004))
        o = join(parts)
        o.rotation_euler = (0, rot, 0)
        o.location = (-.95, 0, z)
        return o
    arms = [bar(1.58, 0), bar(1.80, -.36)]
    pin = puck((-.86, -.2, 1.70), .1, .1, mat('#ffc233', .3, .6, .1), .03, (PI / 2, 0, 0))
    look = eyes([([eye((x, -.22, .98), .13)], (x, -.22, .98)) for x in (-.34, .34)])
    face = [smile((0, -.23, .72), .18, .03), cheek((-.66, -.21, .72), .12, '#ffb0a0'), cheek((.66, -.21, .72), .12, '#ffb0a0')]
    feet = [ball((x, -.05, .11), (.2, .28, .13), dark) for x in (-.45, .45)]
    play = extrude(rounded([(-.27, -.33), (.36, 0), (-.27, .33)], .22, 8), .24, mat('#ffc233', .3, .6, .15), .08, (1.20, -.36, .40), (0, 0, -.2))
    return [body, arms[0], part([arms[1]], 'clap', (-.86, 0, 1.76)), pin, *look, *face, *feet, play]


def drop():
    """WinMac: o Pingo."""
    blue = mat('#3d9bff', 0.12, 1.0, 0.35)

    def f(d):
        t = max(0, d.z)
        r = 1 - .46 * t ** 1.8
        return (d.x * .92 * r, d.y * .84 * r, d.z * (.88 if d.z < 0 else .88 + .50 * t ** 2.4))
    body = shape(f, blue, (0, 0, 1.02), detail=6)
    arms = [ball((-.98, -.08, .92), (.24, .14, .15), blue, (0, .5, 0)), tube([(.84, -.05, 1.0), (1.08, -.12, 1.22), (1.14, -.16, 1.5)], .13, blue)]
    feet = [ball((x, -.12, .13), (.24, .3, .14), blue) for x in (-.32, .32)]
    e = part([eye((-.32, -.765, 1.08), .15, 1.3, yaw=-.3)], 'eye_l', (-.32, -.765, 1.08))
    wink = smile((.33, -.80, 1.10), .14, .032, curve=-.5, bow=.03)
    mouth = smile((.02, -.86, .82), .15, .03, bow=.02)
    pink = [cheek((-.60, -.60, .80), .13, '#ff9ed0', -.75), cheek((.60, -.60, .80), .13, '#ff9ed0', .75)]
    shine = ball((-.40, -.50, 1.62), (.07, .04, .19), mat('#ffffff', .3, 0, 0, glow=.7), (0.35, .42, 0))
    return [body, arms[0], part([arms[1]], 'arm', (.86, -.05, 1.0)), *feet, e, wink, mouth, *pink, shine]


def puppy():
    """NetPet: o Paçoca, vira-lata caramelo."""
    fur = mat('#e2a056', 0.6, 0.08, 0.2, sheen=.3)
    cream = mat('#ffe9c9', 0.6, 0.08, 0.25, sheen=.3)
    brown = mat('#b3682c', 0.6, 0.08, 0.15, sheen=.3)
    body = melt([
        ball((0, .22, .62), (.52, .52, .62), fur), ball((0, -.02, .92), (.42, .40, .42), fur),
        ball((-.42, .22, .34), (.28, .42, .33), fur), ball((.42, .22, .34), (.28, .42, .33), fur),
        tube([(-.22, -.28, .84), (-.24, -.42, .16)], .17, fur), tube([(.22, -.28, .84), (.24, -.42, .16)], .17, fur),
    ], .04, 10)
    paws = [ball((x, y, .12), (.19, .24, .13), cream) for x, y in ((-.25, -.52), (.25, -.52), (-.52, -.22), (.52, -.22))]
    chest = ball((0, -.32, .84), (.26, .16, .32), cream)
    tail = tube([(0, .68, .4), (.34, .92, .62), (.62, .86, 1.0)], .12, fur, [1, 1, .7])
    head = melt([ball((0, -.14, 1.56), (.66, .56, .56), fur), ball((-.26, -.36, 1.36), (.3, .3, .24), fur),
                 ball((.26, -.36, 1.36), (.3, .3, .24), fur)], .04, 10)
    snout = melt([ball((-.13, -.66, 1.36), (.23, .24, .18), cream), ball((.13, -.66, 1.36), (.23, .24, .18), cream),
                  ball((0, -.58, 1.28), (.22, .22, .16), cream)], .03, 8)
    blaze = ball((0, -.58, 1.80), (.1, .14, .27), cream, (.42, 0, 0))
    nose = ball((0, -.90, 1.47), (.13, .09, .09), mat(INK, .15, 1, 0))
    tongue = ball((0, -.82, 1.16), (.10, .07, .16), mat('#ff7a90', .35, .5, .3), (.3, 0, 0))
    look = eyes([([eye((x, -.645, 1.64), .115, yaw=x * .8)], (x, -.645, 1.64)) for x in (-.29, .29)], 'head')
    ears = [ball((s * .66, -.10, 1.50), (.15, .27, .46), brown, (0, s * -.22, 0)) for s in (-1, 1)]
    collar = ring((0, -.06, 1.10), .43, .07, mat('#7c4dff', .35, .5, .1), (.12, 0, 0))
    tag = puck((0, -.54, .98), .12, .05, mat('#ffc233', .25, .6, .1), .02, (PI / 2, 0, 0))
    ears = [part([o], 'ear_' + side, (s * .60, -.10, 1.86), 'head') for o, side, s in zip(ears, 'lr', (-1, 1))]
    return [body, *paws, chest, part([tail], 'tail', (0, .66, .4)), part([head, snout, blaze, nose, tongue], 'head', (0, 0, 1.12)), *look, *ears,
            collar, tag]


def diary():
    """Memora"""
    cover = mat('#ffd24a', 0.42, 0.35, 0.18)
    dark = mat('#232028', 0.4, 0.4, 0.05)
    paper = mat('#fffaf0', 0.6, 0.1, 0.25)
    book = [box((0, -.21, 1.02), (1.5, .12, 1.9), cover, .055), box((0, .21, 1.02), (1.5, .12, 1.9), cover, .055),
            box((-.71, 0, 1.02), (.14, .54, 1.9), cover, .06), box((.03, 0, 1.02), (1.36, .34, 1.76), paper, .04)]
    band = box((.50, 0, 1.02), (.12, .58, 1.93), dark, .03)
    mark = box((.14, -.02, .06), (.16, .05, .42), mat('#ff5a7a', .4, .4, .1), .02)
    look = eyes([([eye((x - .14, -.28, 1.18), .115)], (x - .14, -.28, 1.18)) for x in (-.26, .26)])
    face = [smile((-.14, -.285, .94), .14, .028), cheek((-.60, -.27, .94), .1, '#ff9b7a'), cheek((.28, -.27, .94), .1, '#ff9b7a')]
    star = []
    for i in range(10):
        a = PI / 2 + i * PI / 5
        r = .15 if i % 2 == 0 else .07
        star.append((r * math.cos(a), r * math.sin(a)))
    st = extrude(star, .05, dark, .015, (-.14, -.28, 1.66))
    wood = mat('#8b5cf6', .35, .5, .12)
    pencil = join([puck((0, 0, .1), .12, 1.15, wood, .02), lathe([(.12, .67), (.03, .92)], mat('#ffe2b8', .6, 0, .2)),
                   ball((0, 0, .92), (.035, .035, .06), dark), puck((0, 0, -.52), .125, .12, mat('#d9d6e3', .3, .5, 0, .6), .02),
                   puck((0, 0, -.64), .12, .16, mat('#ff8fb0', .5, .2, .2), .06)])
    pencil.rotation_euler = (-.1, .30, 0)
    pencil.location = (1.12, -.2, .72)
    return [*book, band, mark, *look, *face, st, part([pencil], 'pencil', (.94, -.2, .12))]


def house():
    """Casa 43"""
    wall = mat('#fbf6ee', 0.55, 0.1, 0.2)
    terra = mat('#d9764a', 0.55, 0.15, 0.12)
    slab = mat('#4a4558', 0.45, 0.3, 0.05)
    glass = mat('#ffd98a', 0.25, 0.6, 0, glow=.9)
    grass = mat('#7ccb5b', 0.7, 0.05, 0.2)
    wood = mat('#a8643a', 0.5, 0.25, 0.1)
    base = puck((0, 0, .11), 1.42, .22, grass, .1)
    low = box((-.02, .12, .62), (1.72, 1.24, .84), wall, .07)
    upper = box((.22, .02, 1.40), (1.36, 1.24, .78), terra, .07)
    r1 = box((-.30, .10, 1.06), (1.26, 1.38, .10), slab, .04)
    r2 = box((.22, .02, 1.84), (1.54, 1.42, .12), slab, .05)
    win = [box((-.02, -.62, 1.42), (.40, .06, .40), glass, .03), box((.50, -.62, 1.42), (.40, .06, .40), glass, .03),
           box((-.52, -.52, .66), (.42, .06, .42), glass, .03)]
    bars = [box((x, -.655, 1.42), (.04, .04, .40), slab, .01) for x in (-.02, .50)] + [box((-.52, -.555, .66), (.04, .04, .42), slab, .01)]
    door = [box((.26, -.52, .53), (.38, .08, .64), wood, .05), ball((.37, -.58, .53), .03, mat('#ffc233', .25, .6, 0))]
    path = [ball((.26 + dx, y, .21), (.2, .11, .035), mat('#efe6d8', .6, .1, .1)) for dx, y in ((0, -.72), (.05, -.97), (.0, -1.2))]
    tree = [tube([(-1.0, -.30, .2), (-1.0, -.30, .72)], .07, wood),
            melt([ball((-1.0, -.30, 1.02), .34, grass), ball((-.84, -.22, 1.28), .25, grass), ball((-1.12, -.26, 1.30), .24, grass)], .04, 6)]
    bush = [ball((.88, -.66, .32), (.24, .2, .2), grass), ball((1.08, -.50, .28), (.17, .16, .15), grass)]
    return [base, low, upper, r1, r2, *win, *bars, *door, *path, part(tree, 'tree', (-1.0, -.30, .2)), *bush]


def bubu():
    """Bubu"""
    skin = mat('#a9714b', 0.5, 0.25, 0.2)

    def f(d):
        k = .5 - .5 * d.z
        r = .56 + .44 * (k ** .75)
        z = d.z if d.z > 0 else d.z * .74
        return (d.x * 1.0 * r, d.y * .86 * r, z * 1.06)
    body = shape(f, skin, (0, 0, .80), detail=6)
    white = mat('#ffffff', 0.15, 0.9, 0.05)
    ink = mat(INK, 0.1, 1.0, 0)
    look = []
    for s in (-1, 1):
        look += [([ball((s * .25, -.58, 1.14), (.21, .13, .24), white), ball((s * .21, -.695, 1.12), (.105, .035, .125), ink),
                 ball((s * .21 - .04, -.725, 1.17), (.034, .016, .04), mat('#ffffff', .3, 0, 0, glow=.9), detail=3)], (s * .25, -.58, 1.14))]
    look = eyes(look)
    mouth = smile((0, -.755, .80), .15, .03, curve=.6, bow=.02)
    pink = [cheek((s * .50, -.60, .82), .12, '#ff8f8f', s * .7) for s in (-1, 1)]
    leaf = mat('#64c04a', 0.4, 0.35, 0.3)
    sprout = [tube([(0, 0, 1.82), (.02, -.02, 2.04)], .035, leaf),
              ball((-.20, -.02, 2.13), (.23, .11, .055), leaf, (0, .45, 0)), ball((.24, -.02, 2.13), (.23, .11, .055), leaf, (0, -.45, 0))]
    bowm = mat('#ff5fa2', 0.4, 0.4, 0.2)
    bow = join([ball((-.17, 0, 0), (.19, .10, .15), bowm, (0, .3, 0)), ball((.17, 0, 0), (.19, .10, .15), bowm, (0, -.3, 0)), ball((0, -.05, 0), .085, bowm)])
    bow.rotation_euler = (0, .5, .3)
    bow.location = (.42, -.36, 1.56)
    arms = [ball((s * .84, -.18, .66), (.13, .15, .24), skin, (0, s * -.55, 0)) for s in (-1, 1)]
    arms = [part([o], 'arm_' + side, (s * .78, -.14, .82)) for o, side, s in zip(arms, 'lr', (-1, 1))]
    return [body, *look, mouth, *pink, part(sprout, 'sprout', (0, 0, 1.82)), bow, *arms]


def gamepad():
    """OpenWii: o celular que vira controle, e a melancia do jogo."""
    grey = mat('#cfcfe0', 0.4, 0.4, 0.1)
    blue = mat('#2aa7ff', 0.35, 0.5, 0.15)
    phone = [box((0, 0, 0), (1.16, .24, 2.0), mat('#3a3358', .3, .6, .05), .12, seg=8), box((0, -.115, 0), (1.0, .06, 1.84), mat('#e9f5ff', .2, .8, .1), .03)]
    pad = [box((0, -.17, .50), (.44, .10, .15), grey, .045), box((0, -.17, .50), (.15, .10, .44), grey, .045)]
    btn = [puck((0, -.17, -.52), .17, .11, blue, .045, (PI / 2, 0, 0))]
    lights = [ball((-.21 + i * .14, -.16, -.80), .032, mat('#5cc8ff' if i == 0 else '#c4c9d8', .3, .3, 0, glow=1.2 if i == 0 else 0), detail=3) for i in range(4)]
    face = [smile((0, -.165, -.12), .11, .024), cheek((-.33, -.15, -.10), .075), cheek((.33, -.15, -.10), .075)]
    pose = Matrix.Translation((-.30, .05, 1.06)) @ Euler((.05, .16, .12)).to_matrix().to_4x4()
    p = join([*phone, *pad, *btn, *lights, *face])
    p.data.transform(pose)
    look = []
    for x in (-.20, .20):
        e = eye((x, -.16, .08), .085)
        apply([e])
        e.data.transform(pose)
        look.append(([e], pose @ Vector((x, -.16, .08))))
    p = part([p], 'phone', (-.30, .05, .4))
    look = eyes(look, 'phone')
    rind = mat('#3fa34d', .4, .4, .15)
    flesh = mat('#ff4d5e', .35, .5, .25)

    def wedge(r, d, m, y=0):
        pts = [(r * math.cos(PI + PI * i / 28), r * math.sin(PI + PI * i / 28)) for i in range(29)]
        return extrude(pts, d, m, .04, (0, y, 0))
    seeds = [ball((x, -.215, z), (.032, .02, .05), mat(INK, .2, .8, 0), detail=3) for x, z in ((-.34, -.16), (-.12, -.30), (.14, -.16), (.36, -.24), (.02, -.50))]
    m = join([wedge(.78, .34, rind), wedge(.70, .38, mat('#e9ffd9', .4, .4, .2)), wedge(.63, .42, flesh), box((0, 0, .0), (1.30, .40, .05), flesh, .02), *seeds])
    m.rotation_euler = (0, -.30, -.18)
    m.location = (.84, -.42, .84)
    return [p, *look, part([m], 'melon', (.84, -.42, .5))]


def bird():
    """Flappy Bird IA: um passarinho piloto, desenho próprio."""
    teal = mat('#35c3b4', 0.4, 0.35, 0.2)
    cream = mat('#fff3d6', 0.5, 0.2, 0.25)
    orange = mat('#ff9a3c', 0.35, 0.5, 0.2)
    body = shape(lambda d: (d.x * .92, d.y * .84, d.z * (.86 if d.z > 0 else .80)), teal, (0, 0, 1.0), detail=5)
    belly = ball((0, -.20, .70), (.62, .66, .46), cream)
    wings = []
    for s in (-1, 1):
        wings.append(melt([ball((s * 1.04, .06, 1.16), (.40, .13, .19), teal, (0, s * -.55, 0)), ball((s * 1.12, .06, .98), (.30, .12, .15), teal, (0, s * -.15, 0))], .035, 6))
    beak = melt([ball((0, -.88, .98), (.19, .20, .10), orange), ball((0, -.84, .89), (.14, .15, .07), orange)], .022, 5)
    look = eyes([([eye((x, -.745, 1.18), .125, yaw=x * .7)], (x, -.745, 1.18)) for x in (-.33, .33)])
    pink = [cheek((x, -.735, .94), .105, '#ff9d8a', x * .8) for x in (-.52, .52)]
    strap = ring((0, .02, 1.50), .725, .055, mat('#5b3a2a', .5, .3, .05), (.16, 0, 0), (1.0, .93, 1))
    gog = []
    for x in (-.27, .27):
        gog += [ring((x, -.66, 1.60), .21, .06, mat('#ffc233', .25, .7, .05), (PI / 2 - .42, 0, x * .5)),
                ball((x, -.65, 1.60), (.20, .08, .20), mat('#b9ecff', .08, 1, .1), (-.42, 0, x * .5))]
    tuft = [tube([(0, .02, 1.82), (x * .5, .06, 2.02), (x, .1, 2.10)], .06, teal, [1.2, 1, .5]) for x in (-.16, .0, .16)]
    feet = [ball((x, -.20, .12), (.17, .24, .09), orange) for x in (-.28, .28)]
    legs = [tube([(x, -.08, .14), (x, -.05, .32)], .05, orange) for x in (-.28, .28)]
    tail = [ball((x, .86, 1.0 + abs(x)), (.12, .30, .08), teal, (.5, 0, -x * 2)) for x in (-.16, 0, .16)]
    wings = [part([o], 'wing_' + side, (s * .80, .06, 1.06)) for o, side, s in zip(wings, 'lr', (-1, 1))]
    return [body, belly, *wings, beak, *look, *pink, strap, *gog, *tuft, *feet, *legs, *tail]


def chapel():
    """Encontro com Deus"""
    wall = mat('#fffaf2', 0.55, 0.15, 0.25)
    roof = mat('#7c5cff', 0.4, 0.4, 0.12)
    warm = mat('#ffc65c', 0.3, 0.4, 0, glow=1.3)
    wood = mat('#a8643a', 0.5, 0.25, 0.1)
    grass = mat('#7ccb5b', 0.7, 0.05, 0.2)
    base = puck((0, .1, .10), 1.30, .20, grass, .09)
    nave = extrude([(-.72, 0), (.72, 0), (.72, .80), (0, 1.42), (-.72, .80)], 1.3, wall, .05, (0, .24, .18))
    slabs = []
    for s in (-1, 1):
        o = box((s * .42, .24, 1.33), (1.10, 1.52, .13), roof, .055, (0, s * .71, 0))
        slabs.append(o)
    tower = box((0, -.48, 1.02), (.58, .46, 1.70), wall, .06)
    hat = lathe([(0, .62), (.05, .58), (.46, .02), (.44, -.04), (0, -.04)], roof, (0, -.48, 1.88), (0, 0, PI / 4), 4)
    soften(hat, 30)
    cross = [box((0, -.48, 2.68), (.075, .075, .42), mat('#ffc233', .25, .6, .05), .03), box((0, -.48, 2.74), (.27, .075, .075), mat('#ffc233', .25, .6, .05), .03)]

    def arch(w, h, d, m, loc):
        pts = [(-w, 0), (w, 0)] + [(w * math.cos(PI * i / 16), h + w * math.sin(PI * i / 16)) for i in range(17)]
        return extrude(pts, d, m, .015, loc)
    parts = [arch(.17, .36, .10, wood, (0, -.71, .18)), arch(.10, .14, .08, warm, (0, -.71, 1.32)),
             arch(.09, .22, .08, warm, (-.50, -.42, .56)), arch(.09, .22, .08, warm, (.50, -.42, .56))]
    trees = [melt([ball((x, -.42, .56), (.22, .22, .30), grass), ball((x, -.42, .84), (.15, .15, .22), grass)], .035, 5) for x in (-1.0, 1.0)]
    trees = [part([o], 'tree_' + side, (x, -.42, .2)) for o, side, x in zip(trees, 'lr', (-1.0, 1.0))]
    return [base, nave, *slabs, tower, hat, *cross, *parts, *trees]


def gavel():
    """BCI-ON1: o martelo dos lances."""
    wood = mat('#b86a3a', 0.35, 0.55, 0.12)
    dark = mat('#8a4a26', 0.35, 0.5, 0.08)
    gold = mat('#ffc233', 0.25, 0.7, 0.05)
    head = [puck((0, 0, 0), .52, 1.36, wood, .10, (0, PI / 2, 0))]
    head += [puck((x, 0, 0), .59, .16, dark, .06, (0, PI / 2, 0)) for x in (-.62, .62)]
    head += [ring((x, 0, 0), .53, .045, gold, (0, PI / 2, 0)) for x in (-.40, .40)]
    face = [smile((0, -.525, -.13), .11, .025)]
    handle = [puck((0, 0, -.98), .13, 1.2, dark, .05), ball((0, 0, -1.58), (.19, .19, .17), wood), ring((0, 0, -.50), .15, .04, gold)]
    pose = Matrix.Translation((.12, .05, 1.62)) @ Euler((.0, .52, .16)).to_matrix().to_4x4()
    g = join([*head, *face, *handle])
    g.data.transform(pose)
    look = []
    for x in (-.18, .18):
        e = eye((x, -.505, .07), .095)
        apply([e])
        e.data.transform(pose)
        look.append(([e], pose @ Vector((x, -.505, .07))))
    g = part([g], 'gavel', pose @ Vector((0, 0, -1.5)))
    look = eyes(look, 'gavel')
    block = [puck((-.50, -.10, .13), .66, .26, dark, .08), puck((-.50, -.10, .28), .54, .10, wood, .04)]
    zap = extrude([(.06, .34), (-.20, -.04), (-.02, -.04), (-.08, -.34), (.20, .08), (.02, .08), (.14, .34)], .14, gold, .04, (1.12, -.35, .55), (0, .1, -.2))
    return [g, *look, *block, zap]


ALL = {
    'comandou': burger, 'meuplanejai': planejai, 'tekvosoft-chat': chat, 'manutencao-ativos': gear, 'meta-bot': robot,
    'postop': clapper, 'winmac': drop, 'netpet': puppy, 'memora': diary, 'casa-43': house, 'bubu': bubu,
    'openwii': gamepad, 'flappy-bird-ia': bird, 'encontro-com-deus': chapel, 'bci-on1': gavel,
}
