"""O personagem do David e a mesa dele. As peças que se mexem no site saem com nome próprio."""
from kit import *  # noqa: F403

PI = math.pi


def _step(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


SKIN, BLUSH, HAIR = '#f3c2a4', '#ea957f', '#17100d'


def _bump(p, c, r):
    """1 no centro `c`, caindo até 0 na distância `r`."""
    return max(0, 1 - (Vector(p) - Vector(c)).length / r) ** 1.5


def skull():
    """O rosto dele: testa alta, maçãs altas de quem sorri e maxilar que fecha no queixo."""
    clay = mat(SKIN)
    parts = [ball((0, .10, .30), (.74, .80, .66), clay), ball((0, -.10, -.12), (.66, .66, .70), clay),
             ball((0, -.16, -.50), (.47, .50, .36), clay), ball((0, -.44, -.74), (.27, .24, .20), clay)]
    for s in (-1, 1):
        parts += [ball((s * .36, -.06, -.42), (.24, .34, .26), clay), ball((s * .37, -.50, -.20), (.21, .20, .16), clay)]
    parts.append(tube([(-.46, -.52, .20), (-.2, -.68, .19), (0, -.70, .16), (.2, -.68, .19), (.46, -.52, .20)], .075, clay, [.6, 1, .8, 1, .6]))
    return melt(parts, .032, 14)


def _hairline(x):
    """Altura onde o cabelo começa na testa; as entradas sobem dos lados."""
    x = abs(x)
    return .67 + .075 * _step(.08, .40, x) - .26 * _step(.46, .66, x)


def _temple(z):
    """Até onde o cabelo dos lados vem para a frente, em y."""
    return -.50 + (.7 - z) * .38


def _side(p):
    """Quanto do lado da cabeça é cabelo raspado (degradê), de 0 a 1."""
    edge = _temple(p.z)
    return _step(edge - .035, edge + .045, p.y) * _step(-.16, .40, p.z) * _step(.40, .56, abs(p.x) + max(0, p.y))


def _goatee(x, z):
    """Cavanhaque: bigode que desce pelos cantos da boca e fecha no queixo. Positivo por dentro."""
    ax = abs(x)
    top = -.312 + .018 * math.exp(-((ax - .11) / .08) ** 2) - .9 * max(0, ax - .24) ** 1.6
    side = .425 - .15 * _step(-.68, -.98, z)
    lip = ((ax / .350) ** 2.4 + (abs(z + .570) / .180) ** 2.4) ** (1 / 2.4) - 1
    return min(top - z, (side - ax), lip * .22)


def head():
    base = skull()
    face = Surface(base)

    def tone(p):
        c = SKIN
        pink = max(_bump(p, (s * .40, -.66, -.17), .34) for s in (-1, 1)) * .42
        c = blend(c, BLUSH, pink)
        if p.y < .15:
            # barba por fazer no maxilar e em volta do cavanhaque
            jaw = _step(-.26, -.52, p.z) * _step(.10, -.05, p.y)
            c = blend(c, '#b98d78', jaw * .42)
            if p.y < -.12:
                c = blend(c, '#4a362d', _step(-.055, .03, _goatee(p.x, p.z)) * .9)
        c = blend(c, '#1a1310', _side(p))
        top = _step(-.03, .05, p.z - _hairline(p.x)) if p.y < 0 else _step(-.45, .05, p.z)
        return blend(c, '#1a1310', top * _step(-.05, .35, p.z - .15))
    paint(base, tone)
    base.data.materials.clear()
    base.data.materials.append(painted(.5, .12, .3))
    parts = [base]
    skin = mat(SKIN, .5, .12, .3)
    rosy = mat('#ea9f86', .5, .12, .35)

    # nariz
    parts.append(melt([tube([(0, -.70, .12), (0, -.80, -.06), (0, -.88, -.18)], .085, skin, [.7, .85, 1]), ball((0, -.885, -.20), (.115, .105, .098), skin),
                       ball((-.095, -.80, -.225), (.075, .085, .062), skin), ball((.095, -.80, -.225), (.075, .085, .062), skin)], .018, 7, skin))
    # orelhas à mostra
    for s in (-1, 1):
        ear = melt([ball((0, 0, 0), (.05, .11, .17), rosy), ring((0, .01, .01), .115, .034, rosy, (0, PI / 2, 0), (1.45, 1, 1)),
                    ball((-s * .05, -.02, -.02), (.07, .09, .15), rosy)], .018, 5, rosy)
        ear.rotation_euler = (.10, s * .16, s * -.55)
        ear.location = (s * .775, .02, -.16)
        parts.append(ear)

    # cabelo curto, com volume só em cima
    dark = mat(HAIR, .58, .05, .0)

    def edges(p):
        """Distância até a linha da frente (testa e têmporas) e até o degradê de baixo."""
        front = max(p.z - _hairline(p.x), p.y - _temple(p.z) - .03)
        return front, p.z - (.40 - .18 * _step(.0, .7, p.y))

    def k_of(p):
        return min(edges(p))

    def hair(d):
        p = face.out(d)
        front, side = edges(p)
        k = _step(0, .12, front) * (.10 + .90 * _step(.02, .42, side))
        top = _step(.30, .80, p.z)
        quiff = _step(.45, .85, p.z) * _step(.25, -.45, p.y)
        lock = math.sin((p.x * 1.0 + p.y * .55) * 17 + 1.5 * math.sin(p.y * 4)) * .5 + .5
        g = -.010 + .012 * _step(0, .03, front) * _step(.0, .10, side) + (.045 + .06 * top + .055 * quiff) * (.84 + .16 * lock) * k
        q = p + Vector(d) * g
        q.x += .05 * quiff * k
        q.y -= .03 * quiff * k
        return q
    crown = shape(hair, dark, detail=7, keep=lambda d: k_of(face.out(d)) > -.004)
    m = crown.modifiers.new('s', 'SMOOTH')
    m.factor, m.iterations = .5, 6
    apply([crown])
    parts.append(crown)

    # cavanhaque
    fuzz = mat('#261b16', .8, .0, .0)

    def mask(d):
        p = face.out(d)
        return _goatee(p.x, p.z) if p.y < -.10 else -1

    def beard(d):
        return face.out(d, -.006 + .036 * _step(0, .055, mask(d)))
    goat = shape(beard, fuzz, detail=7, keep=lambda d: d.z < 0 and d.y < 0 and mask(d) > -.008)
    m = goat.modifiers.new('s', 'SMOOTH')
    m.factor, m.iterations = .5, 9
    apply([goat])
    parts.append(goat)

    # sorriso aberto, com os dentes de cima
    def up(x):
        return -.424 + .20 * x * x

    def low(x):
        return -.556 + 1.45 * x * x

    W = .312
    parts.append(drape(face, lambda u, v: ((u * 2 - 1) * W, up((u * 2 - 1) * W) * (1 - v) + min(up((u * 2 - 1) * W), low((u * 2 - 1) * W)) * v), .006,
                       mat('#ffffff', .22, .7, .1), 44, 8))
    lip = mat('#cf8472', .5, .15, .25)
    xs = [i / 8 * 2 - 1 for i in range(9)]
    parts.append(tube([face.front(x * .325, up(x * .325) + .010, .004) for x in xs], .018, mat('#b9705f', .5, .15, .2), [.5, .8, 1, 1.1, .95, 1.1, 1, .8, .5]))
    parts.append(tube([face.front(x * .318, low(x * .318) - .018, .002) for x in xs], .030, lip, [.35, .6, .9, 1.1, 1.15, 1.1, .9, .6, .35]))
    h = join(parts, 'david_head')

    brow = mat('#241914', .65, .08, .05)
    out = [h]
    for s, side in ((-1, 'l'), (1, 'r')):
        out += _eye(face, s, side)
        # sobrancelhas grossas, mais cheias perto do nariz
        pts = [(s * .165, .236), (s * .27, .262), (s * .39, .262), (s * .545, .185)]
        b = tube([face.front(x, z, .016) for x, z in pts], .041, brow, [.85, 1.08, .95, .35])
        b.name = 'david_brow_' + side
        out.append(pivot(b, face.front(s * .34, .22)))
    return out


def _eye(face, s, side):
    """Olho castanho com pálpebras. O globo gira para olhar; a pálpebra de cima gira para piscar."""
    r = .170
    at = face.front(s * .292, .022) + Vector((0, r * .66, 0))
    turn = Matrix.Rotation(s * .16, 4, 'Z')

    globe = ball((0, 0, 0), r, mat('#fffaf5', .12, .9, .05), detail=4)
    pieces = [globe]
    for angle, k, color in ((.66, 1.006, '#2e1a11'), (.59, 1.010, '#6d4226'), (.34, 1.014, '#120c0a')):
        disc = [(r * k * math.sin(angle * i / 6), r * k * math.cos(angle * i / 6)) for i in range(7)]
        pieces.append(lathe(disc[::-1], mat(color, .1, 1, 0), rot=(PI / 2, 0, 0), steps=40))
    white = mat('#ffffff', .3, 0, 0, glow=.9)
    pieces += [ball((-.045, -r * .985, .058), (.027, .012, .030), white, detail=3), ball((.045, -r * .99, -.045), (.012, .008, .013), white, detail=3)]
    e = join(pieces, 'david_eye_' + side)
    e.location = at

    def lid(lo, hi, k, color):
        """Casca entre dois ângulos, medidos da frente (0) para cima."""
        def ok(d):
            return lo < math.atan2(d.z, -d.y) < hi
        return shape(lambda d: Vector(d) * r * k, mat(color, .5, .1, .3), detail=5, keep=ok)

    def rim(angle, k, t, color):
        pts = [(math.cos(a) * r * k, -math.sin(a) * r * k * math.cos(angle), math.sin(a) * r * k * math.sin(angle)) for a in [PI * i / 12 for i in range(13)]]
        return tube(pts, t, mat(color, .5, .1, .1), [.5] + [1] * 11 + [.5])
    top = join([lid(.64, 2.9, 1.055, '#e8ae90'), rim(.64, 1.05, .015, '#2a1a14')], 'david_lid_' + side)
    under = join([lid(-2.9, -.38, 1.05, '#eab091'), rim(-.38, 1.045, .009, '#c98a70')], 'david_under_' + side)
    for o in (top, under):
        o.data.transform(turn)
        o.location = at
    return [e, top, under]


SUIT, SHIRT, TIE = '#9aa4b2', '#d6e8fb', '#5fbbe6'


def body():
    """Paletó cinza, camisa e gravata azul-claras, como na foto do site."""
    cloth = mat(SUIT, .72, .03, .05, sheen=.3)
    torso = melt([ball((0, .08, .10), (.82, .50, .88), cloth), ball((-.60, .06, .50), (.32, .34, .32), cloth), ball((.60, .06, .50), (.32, .34, .32), cloth),
                  ball((0, .10, .72), (.46, .36, .26), cloth)], .045, 10)
    chest = Surface(torso)
    shirt = mat(SHIRT, .6, .05, .1)
    silk = mat(TIE, .35, .35, .05, sheen=.3)
    neck = tube([(0, .06, .70), (0, .02, 1.25)], .285, mat('#e5ac8c', .5, .12, .3), [1.02, .98])
    top, end = .92, -.05
    front = drape(chest, lambda u, v: ((u * 2 - 1) * (.33 * (1 - v) + .02), top + (end - top) * v), .014, shirt, 20, 24)
    tie = drape(chest, lambda u, v: ((u * 2 - 1) * (.052 + .06 * v), top - .10 + (end - top + .06) * v), .040, silk, 8, 24, .03)
    knot = melt([ball((0, -.36, .90), (.085, .07, .075), silk), ball((0, -.38, .83), (.055, .055, .06), silk)], .018, 4, silk)
    lapel = mat('#8b95a4', .72, .03, .05, sheen=.3)
    flaps = []
    for s in (-1, 1):
        def fold(u, v, s=s):
            z = .73 + (end - .73) * v
            inner = .27 * (1 - v) + .015
            wide = .24 * (1 - _step(.55, 1, v)) + .02
            if .33 < v < .40:
                wide -= .10
            return s * (inner + wide * u), z + .04 * u * (1 - v)
        flaps.append(drape(chest, fold, .024, lapel, 10, 40, .028))
    # colarinho dobrado, com as pontas para a frente
    for s in (-1, 1):
        def fold(u, v, s=s):
            a = .13 + .30 * v * (1 - u) ** 3 + (PI - .13) * u
            wide = .315 + .10 * v + .03 * v * (1 - u) ** 4
            z = 1.13 - .07 * (1 - u) ** 2 - v * (.15 + .13 * (1 - u) ** 5)
            return s * wide * math.sin(a), .04 - wide * .98 * math.cos(a), z
        flaps.append(sheet(fold, shirt, 36, 6, .03))
    return join([torso, neck, front, tie, knot, *flaps], 'david_body')


SHOULDER, ELBOW, WRIST = Vector((.74, .02, .50)), Vector((1.0, -.20, .04)), Vector((.46, -1.06, -.06))


def arm(s):
    """Braço em duas partes, com bola no cotovelo: o antebraço levanta para acenar."""
    cloth = mat(SUIT, .72, .03, .05, sheen=.3)
    flip = Vector((s, 1, 1))
    a, b, c = (Vector(p * f for p, f in zip(v, flip)) for v in (SHOULDER, ELBOW, WRIST))
    side = 'l' if s < 0 else 'r'
    upper = melt([tube([a, a.lerp(b, .5) + Vector((s * .06, 0, 0)), b], .205, cloth, [1.15, 1.08, 1])], .04, 6)
    upper.name = 'david_arm_' + side
    way = (c - b).normalized()
    sleeve = melt([tube([b, b.lerp(c, .5), c - way * .10], .2, cloth, [1.0, .95, .84])], .04, 6)
    turn = way.to_track_quat('Z', 'Y').to_euler()
    cuff = puck(c - way * .01, .166, .15, mat(SHIRT, .6, .05, .1), .03, turn)
    fore = join([sleeve, cuff], 'david_fore_' + side)
    return [upper, pivot(fore, b)]


def hand(s):
    skin = mat(SKIN, .5, .12, .3)
    parts = [ball((0, 0, 0), (.15, .17, .10), skin)]
    for x in (-.10, -.035, .035, .10):
        parts.append(tube([(x, -.08, .01), (x * 1.22, -.24, .02), (x * 1.34, -.36 + abs(x) * .35, .0)], .044, skin))
    parts.append(tube([(-s * .09, .03, 0), (-s * .21, -.06, .0), (-s * .25, -.15, .0)], .048, skin))
    o = melt(parts, .02, 4)
    o.name = 'david_hand_' + ('l' if s < 0 else 'r')
    o.location = (s * .36, -1.20, -.07)
    o.rotation_euler = (0, 0, s * .5)
    return o


def laptop():
    """Visto de trás: quem olha a página vê a tampa."""
    grey = mat('#d9d5ea', 0.3, 0.5, 0, .25)
    dark = mat('#2a2536', 0.35, 0.5, 0.02)
    base = box((0, 0, .05), (1.62, 1.08, .09), grey, .04)
    keys = box((0, .10, .098), (1.40, .52, .02), dark, .008)
    lid = box((0, 0, .47), (1.62, .075, .96), grey, .036)
    screen = box((0, .037, .48), (1.50, .012, .84), mat('#b79bff', .4, 0, 0, glow=1.6), .004)
    logo = text('d.', .40, .02, mat('#8b5cf6', .3, .5, 0, glow=.8), (0, -.045, .48), bevel=.006)
    top = join([lid, screen, logo])
    top.rotation_euler = (.30, 0, 0)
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
    arms = [*arm(-1), *arm(1)]
    hands = [hand(-1), hand(1)]
    off = Vector((0, 1.05, .26))
    for o in (b, *arms, *hands):
        o.location += off
    h = head()
    for o in h:
        o.location += off + Vector((0, -.04, 2.0))
    return [d, lap, m, p, b, *arms, *hands, *h]
