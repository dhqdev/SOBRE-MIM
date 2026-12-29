"""O personagem do David e a mesa dele. As peças que se mexem no site saem com nome próprio."""
from kit import *  # noqa: F403

PI = math.pi
HEAD = Vector((0, 0, 0))


def _step(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def skull(d, grow=0.0):
    """Formato da cabeça: testa redonda, maxilar marcado e queixo curto."""
    low = max(0, -d.z)
    x = d.x * (.80 - .10 * low ** 1.6)
    y = d.y * (.78 if d.y < 0 else .82)
    z = d.z * (.90 if d.z > 0 else .86)
    if d.y < 0:
        y -= .05 * _step(.45, .95, low) * -d.y  # queixo
    p = Vector((x, y, z))
    n = Vector((d.x / .8, d.y / .8, d.z / .9)).normalized()
    return p + n * grow


def head():
    skin = mat('#eab38c', 0.5, 0.12, 0.35)
    dark = mat('#2e211b', 0.55, 0.22, 0.05)
    parts = [shape(skull, skin, detail=6)]
    parts += [ball((s * .80, .06, -.04), (.11, .15, .20), skin, (0, 0, s * .3)) for s in (-1, 1)]
    parts += [ball((0, -.83, -.10), (.105, .12, .09), skin)]

    # cabelo: degradê dos lados e volume em cima, penteado para o lado
    def line(d):
        front = .54 + .05 * math.cos(d.x * 7)
        side = .02 if abs(d.x) > .72 else front
        back = -.42
        if d.y < -.1:
            w = _step(.60, .84, abs(d.x))
            return front * (1 - w) + (-.02) * w
        w = _step(-.1, .45, d.y)
        return side * (1 - w) + back * w if abs(d.x) > .5 else (.3 * (1 - w) + back * w)

    def hair(d):
        k = d.z - line(d)
        edge = _step(0, .10, k)
        top = _step(.35, .75, d.z)
        quiff = _step(.35, .8, d.z) * _step(-.15, -.7, d.y)
        g = .032 + .12 * top + .12 * quiff
        a = d.x * 1.0 + d.y * .35
        g *= 1 + .16 * math.sin(a * 15) * top
        p = skull(d, -.02 + g * edge)
        p.x += .06 * quiff
        return p
    parts.append(shape(hair, dark, detail=6, keep=lambda d: d.z - line(d) > -.02))

    # barba curta, rente ao maxilar
    stubble = mat('#5a3d2e', 0.75, 0.05, 0.1)

    def bline(d):
        """> 0 dentro da barba."""
        if d.y > .10:
            return -1
        k = -.50 - d.z + _step(.50, .82, abs(d.x)) * .50
        mouth = math.hypot(d.x / .36, (d.z + .40) / .20) - 1
        return min(k, mouth * .35)

    def beard(d):
        return skull(d, -.014 + .040 * _step(0, .10, bline(d)))
    parts.append(shape(beard, stubble, detail=7, keep=lambda d: bline(d) > -.02))
    parts.append(melt([tube([(-.30, -.735, -.345), (-.14, -.812, -.262), (0, -.832, -.272), (.14, -.812, -.262), (.30, -.735, -.345)],
                            .034, stubble, [.5, 1, .9, 1, .5])], .014, 3))

    # sorriso aberto, com dentes
    def grin(w, h, deep):
        def f(d):
            z = d.z * h if d.z < 0 else d.z * h * .16
            x = d.x * w
            return (x, d.y * deep + .42 * x * x, z + .9 * x * x)
        return f
    parts.append(shape(grin(.235, .165, .05), mat('#8a2f35', .5, .3, .1), (0, -.752, -.345), detail=5))
    parts.append(shape(grin(.205, .085, .05), mat('#ffffff', .25, .6, .1), (0, -.772, -.345), detail=5))
    # sobrancelhas
    for s in (-1, 1):
        parts.append(tube([(s * .16, -.775, .315), (s * .31, -.735, .345), (s * .47, -.645, .265)], .040, dark, [1, 1.05, .6]))
        parts.append(cheek((s * .47, -.625, -.19), .11, '#f08e77', s * .7))
    # fone de ouvido
    lil = mat('#8b5cf6', 0.3, 0.7, 0.15)
    pale = mat('#f3efff', 0.35, 0.5, 0.2)
    arch = [(1.0 * math.cos(a), .06, .02 + 1.10 * math.sin(a)) for a in [PI * i / 10 for i in range(11)]]
    parts.append(tube(arch, .062, pale))
    for s in (-1, 1):
        parts += [puck((s * .90, .06, -.04), .29, .20, pale, .08, (0, PI / 2, 0)), puck((s * 1.01, .06, -.04), .21, .10, lil, .045, (0, PI / 2, 0))]
    h = join(parts, 'david_head')
    eyes = []
    for s in (-1, 1):
        e = eye((s * .295, -.705, .045), .105, 1.25, depth=.5, yaw=s * .42)
        e.name = 'david_eye_' + ('l' if s < 0 else 'r')
        eyes.append(e)
    return [h, *eyes]


def body():
    hood = mat('#6d3df0', 0.62, 0.06, 0.12, sheen=.35)
    deep = mat('#5526cf', 0.65, 0.05, 0.1, sheen=.35)
    cream = mat('#f4efff', 0.5, 0.2, 0.1)
    torso = melt([ball((0, .08, .10), (.80, .52, .85), hood), ball((-.56, .06, .46), (.34, .36, .34), hood), ball((.56, .06, .46), (.34, .36, .34), hood)], .05, 10)
    neck = ball((0, .04, .92), (.27, .27, .3), mat('#eab38c', 0.5, 0.12, 0.35))
    collar = melt([ring((0, .10, .80), .37, .15, deep, (.28, 0, 0)), ball((0, .42, .78), (.42, .22, .30), deep)], .04, 8)
    strings = []
    for s in (-1, 1):
        strings += [tube([(s * .15, -.28, .72), (s * .17, -.47, .50), (s * .16, -.52, .30)], .024, cream), ball((s * .16, -.52, .27), (.034, .034, .06), cream)]
    return join([torso, neck, collar, *strings], 'david_body')


def arm(s):
    hood = mat('#6d3df0', 0.62, 0.06, 0.12, sheen=.35)
    a = melt([tube([(s * .74, .02, .50), (s * 1.02, -.18, .06), (s * .72, -.82, -.08), (s * .50, -1.02, -.06)], .205, hood, [1.15, 1.1, .92, .85])], .045, 6)
    cuff = ring((s * .47, -1.05, -.055), .15, .055, mat('#5526cf', 0.65, 0.05, 0.1, sheen=.35), (PI / 2 - .1, 0, s * .75))
    return join([a, cuff], 'david_arm_' + ('l' if s < 0 else 'r'))


def hand(s):
    skin = mat('#eab38c', 0.5, 0.12, 0.35)
    parts = [ball((0, 0, 0), (.15, .17, .10), skin)]
    for i, x in enumerate((-.10, -.035, .035, .10)):
        parts.append(tube([(x, -.08, .02), (x * 1.1, -.20, .03), (x * 1.12, -.26, -.04)], .042, skin))
    parts.append(tube([(-s * .10, .0, 0), (-s * .18, -.09, .0)], .045, skin))
    o = melt(parts, .02, 4)
    o.name = 'david_hand_' + ('l' if s < 0 else 'r')
    o.location = (s * .36, -1.20, -.09)
    o.rotation_euler = (0, 0, s * .5)
    return o


def laptop():
    """Visto de trás: quem olha a página vê a tampa."""
    grey = mat('#d9d5ea', 0.3, 0.5, 0, .25)
    dark = mat('#2a2536', 0.35, 0.5, 0.02)
    base = box((0, 0, .05), (1.62, 1.08, .09), grey, .04)
    keys = box((0, .10, .098), (1.40, .52, .02), dark, .008)
    lid = box((0, 0, .52), (1.62, .075, 1.06), grey, .036)
    screen = box((0, .037, .53), (1.50, .012, .94), mat('#b79bff', .4, 0, 0, glow=1.6), .004)
    logo = text('d.', .40, .02, mat('#8b5cf6', .3, .5, 0, glow=.8), (0, -.045, .54), bevel=.006)
    top = join([lid, screen, logo])
    top.rotation_euler = (.22, 0, 0)
    top.location = (0, -.53, .07)
    return join([base, keys, top], 'laptop')


def mug():
    c = mat('#ff7a59', 0.35, 0.6, 0.12)
    cup = lathe([(0, 0), (.17, 0), (.20, .03), (.21, .40), (.195, .43), (.175, .41), (.17, .34), (0, .34)], c)
    coffee = puck((0, 0, .345), .172, .02, mat('#4a2c1d', .2, .8, 0), .005)
    h = ring((.24, 0, .22), .105, .032, c, (PI / 2, 0, 0))
    return join([cup, coffee, h], 'mug')


def plant():
    pot = lathe([(0, 0), (.20, 0), (.24, .04), (.29, .36), (.30, .42), (.26, .43), (.25, .36), (0, .36)], mat('#f4efff', 0.45, 0.3, 0.15))
    leaf = mat('#4fb86a', 0.4, 0.4, 0.25)
    leaves = []
    for i in range(9):
        a = i * 2.4
        k = .25 + .55 * (i / 9)
        o = shape(lambda d: (d.x * .15 * (1 - .35 * d.z), d.y * .035, .34 * d.z + .34), leaf, detail=3)
        o.data.transform(Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(.95 - k, 4, 'X'))
        o.location = (0, 0, .36)
        leaves.append(o)
    return join([pot, *leaves], 'plant')


def desk():
    top = box((0, 0, -.11), (4.7, 1.75, .22), mat('#f3ebff', 0.4, 0.35, 0.12), .10, seg=8)
    edge = box((0, 0, -.27), (4.45, 1.55, .14), mat('#c9b5ff', 0.45, 0.3, 0.1), .06)
    legs = [tube([(x, y, -.28), (x * 1.04, y * 1.05, -1.55)], .10, mat('#c9b5ff', 0.45, 0.3, 0.1), [1.1, .7]) for x in (-1.95, 1.95) for y in (-.52, .52)]
    return join([top, edge, *legs], 'desk')


def scene():
    """Tudo no lugar: o tampo da mesa fica em z = 0."""
    d = desk()
    lap = laptop()
    lap.location = (0, -.42, 0)
    m = mug()
    m.location = (1.28, -.35, 0)
    m.rotation_euler = (0, 0, -.5)
    p = plant()
    p.location = (-1.75, .10, 0)
    b = body()
    arms = [arm(-1), arm(1)]
    hands = [hand(-1), hand(1)]
    h = head()
    off = Vector((0, 1.05, .26))
    for o in (b, *arms, *hands):
        o.location += off
    for o in h:
        o.location += off + Vector((0, -.02, 1.86))
    return [d, lap, m, p, b, *arms, *hands, *h]
