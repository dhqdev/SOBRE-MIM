"""O personagem do David e a mesa dele. As peças que se mexem no site saem com nome próprio."""
from kit import *  # noqa: F403

PI = math.pi


def _step(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


SKIN, BLUSH, HAIR = '#f6c3a2', '#f09c84', '#21150f'


def _thin(o, triangles):
    """Tira o excesso de triângulos só das peças muito finas; a pele fica inteira, para não ganhar furinhos."""
    m = o.modifiers.new('d', 'DECIMATE')
    m.ratio = min(1, triangles / sum(len(p.vertices) - 2 for p in o.data.polygons))
    apply([o])
    return o


def _bump(p, c, r):
    """1 no centro `c`, caindo até 0 na distância `r`."""
    return max(0, 1 - (Vector(p) - Vector(c)).length / r) ** 1.5


def skull():
    """O rosto dele: testa alta, maçãs altas de quem sorri e maxilar que fecha no queixo."""
    clay = mat(SKIN)
    parts = [ball((0, .10, .30), (.74, .80, .68), clay), ball((0, -.09, -.12), (.68, .66, .70), clay),
             ball((0, -.17, -.48), (.52, .52, .38), clay), ball((0, -.40, -.76), (.30, .26, .20), clay)]
    for s in (-1, 1):
        parts += [ball((s * .37, -.08, -.42), (.24, .36, .28), clay), ball((s * .33, -.47, -.20), (.24, .20, .20), clay)]
    return melt(parts, .032, 34)


def _hairline(x):
    """Altura onde o cabelo começa na testa; as entradas sobem dos lados."""
    x = abs(x)
    return .66 + .06 * _step(.10, .42, x) - .26 * _step(.47, .67, x)


def _temple(z):
    """Até onde o cabelo dos lados vem para a frente, em y."""
    return -.50 + (.7 - z) * .38


def _side(p):
    """Quanto do lado da cabeça é cabelo raspado (degradê), de 0 a 1."""
    edge = _temple(p.z)
    return _step(edge - .05, edge + .09, p.y) * _step(-.22, .14, p.z) * _step(.40, .56, abs(p.x) + max(0, p.y))


def _mouth(x, z):
    """Distância até a pele limpa em volta da boca; negativa por dentro."""
    return ((abs(x) / .345) ** 2.5 + (abs(z + .572) / .188) ** 2.5) ** (1 / 2.5) - 1


def _goatee(x, z):
    """Cavanhaque: bigode que desce pelos cantos da boca e fecha no queixo. Positivo por dentro."""
    ax = abs(x)
    top = -.325 + .014 * math.exp(-((ax - .10) / .08) ** 2) - 1.1 * max(0, ax - .22) ** 1.6
    side = .405 - .17 * _step(-.62, -.96, z)
    return min(top - z, (side - ax), _mouth(x, z) * .22)


def head():
    base = skull()
    face = Surface(base)

    def tone(p):
        c = SKIN
        pink = max(_bump(p, (s * .42, -.62, -.20), .36) for s in (-1, 1)) * .34
        c = blend(c, BLUSH, pink)
        if p.y < .15:
            # barba por fazer no maxilar e em volta do cavanhaque
            jaw = _step(-.26, -.52, p.z) * _step(.10, -.05, p.y)
            c = blend(c, '#cf9d82', jaw * .34 * _step(-.25, .1, _mouth(p.x, p.z)))
            if p.y < -.12:
                c = blend(c, '#4f382d', _step(-.01, .035, _goatee(p.x, p.z)) * .8)
        fade = _side(p)
        c = blend(blend(c, '#6e4a37', fade * 2), '#1a1310', fade * 2 - 1)
        top = _step(-.03, .05, p.z - _hairline(p.x)) if p.y < 0 else _step(-.45, .05, p.z)
        return blend(c, '#1a1310', top * _step(-.05, .35, p.z - .15))
    paint(base, tone)
    base.data.materials.clear()
    base.data.materials.append(painted(.58, .0, .3))
    parts = [base]
    skin = mat(SKIN, .5, .12, .3)
    rosy = mat('#eeac8d', .5, .12, .35)

    # nariz
    parts.append(melt([tube([(0, -.665, .10), (0, -.745, -.04), (0, -.80, -.14)], .078, skin, [.45, .8, 1]), ball((0, -.815, -.165), (.108, .098, .088), skin),
                       ball((-.088, -.745, -.19), (.066, .078, .054), skin), ball((.088, -.745, -.19), (.066, .078, .054), skin)], .016, 9, skin))
    # orelhas à mostra
    for s in (-1, 1):
        ear = melt([ball((0, 0, 0), (.045, .10, .155), rosy), ring((0, .01, .01), .105, .030, rosy, (0, PI / 2, 0), (1.45, 1, 1)),
                    ball((-s * .05, -.02, -.02), (.07, .08, .14), rosy)], .018, 5, rosy)
        ear.rotation_euler = (.12, s * .14, s * -.42)
        ear.location = (s * .755, .05, -.10)
        parts.append(ear)

    # cabelo curto, com volume só em cima
    dark = mat(HAIR, .58, .05, .0)

    def edges(p):
        """Distância até a linha da frente (testa e têmporas) e até o degradê de baixo."""
        front = max(p.z - _hairline(p.x), p.y - _temple(p.z) - .03)
        return front, p.z - (.31 - .16 * _step(.0, .7, p.y))

    def k_of(p):
        return min(edges(p))

    def hair(d):
        p = face.out(d)
        front, side = edges(p)
        k = _step(0, .12, front) * (.08 + .92 * _step(.04, .48, side))
        top = _step(.30, .80, p.z)
        quiff = _step(.45, .85, p.z) * _step(.25, -.45, p.y)
        lock = math.sin((p.x * 1.0 + p.y * .55) * 17 + 1.5 * math.sin(p.y * 4)) * .5 + .5
        g = -.010 + .012 * _step(0, .03, front) * _step(.0, .10, side) + (.045 + .06 * top + .055 * quiff) * (.84 + .16 * lock) * k
        q = p + Vector(d) * g
        q.x += .05 * quiff * k
        q.y -= .03 * quiff * k
        return q
    crown = shape(hair, dark, detail=7, keep=lambda d: k_of(face.out(d)) > -.022)
    m = crown.modifiers.new('s', 'SMOOTH')
    m.factor, m.iterations = .5, 6
    apply([crown])
    parts.append(_thin(crown, 8500))

    # cavanhaque
    fuzz = mat('#2a1c16', .78, .0, .0)

    def mask(d):
        p = face.out(d)
        return _goatee(p.x, p.z) if p.y < -.10 else -1

    def beard(d):
        return face.out(d, -.014 + .036 * _step(-.016, .05, mask(d)))
    goat = shape(beard, fuzz, detail=7, keep=lambda d: d.z < 0 and d.y < 0 and mask(d) > -.035)
    m = goat.modifiers.new('s', 'SMOOTH')
    m.factor, m.iterations = .5, 9
    apply([goat])
    parts.append(_thin(goat, 7000))

    # sorriso aberto, com os dentes de cima
    def up(x):
        return -.432 + .42 * x * x

    def low(x):
        return -.575 + 1.72 * x * x

    W = .328
    parts.append(drape(face, lambda u, v: ((u * 2 - 1) * W, up((u * 2 - 1) * W) * (1 - v) + min(up((u * 2 - 1) * W), low((u * 2 - 1) * W)) * v), .006,
                       mat('#ffffff', .22, .7, .1), 44, 8))
    lip = mat('#dd9a86', .5, .15, .25)
    xs = [i / 8 * 2 - 1 for i in range(9)]
    parts.append(tube([face.front(x * .322, up(x * .322) + .006, .003) for x in xs], .014, mat('#a8614f', .5, .15, .2), [.4, .7, .9, 1, .9, 1, .9, .7, .4]))
    parts.append(tube([face.front(x * .318, low(x * .318) - .014, .002) for x in xs], .021, lip, [.35, .6, .9, 1.1, 1.15, 1.1, .9, .6, .35]))
    h = join(parts, 'david_head')

    brow = mat('#241914', .65, .08, .05)
    out = [h]
    for s, side in ((-1, 'l'), (1, 'r')):
        out += _eye(face, s, side)
        # sobrancelhas grossas, mais cheias perto do nariz
        pts = [(s * .150, .306), (s * .26, .328), (s * .40, .322), (s * .550, .246)]
        b = tube([face.front(x, z, .010) for x, z in pts], .036, brow, [.80, 1.12, 1, .35])
        b.name = 'david_brow_' + side
        out.append(pivot(b, face.front(s * .34, .27)))
    return out


def _eye(face, s, side):
    """Olho castanho com pálpebras. O globo gira para olhar; a pálpebra de cima gira para piscar."""
    r = .196
    at = face.front(s * .300, .045) + Vector((0, r * .70, 0))
    turn = Matrix.Rotation(s * .16, 4, 'Z')

    globe = ball((0, 0, 0), r, mat('#fffaf5', .12, .9, .05), detail=4)
    pieces = [globe]
    for angle, k, color in ((.68, 1.008, '#2b1710'), (.61, 1.018, '#7a4a29'), (.36, 1.028, '#0f0a08')):
        disc = [(r * k * math.sin(angle * i / 6), r * k * math.cos(angle * i / 6)) for i in range(7)]
        pieces.append(lathe(disc[::-1], mat(color, .1, 1, 0), rot=(PI / 2, 0, 0), steps=40))
    white = mat('#ffffff', .3, 0, 0, glow=.9)
    # os reflexos ficam rentes ao olho, para a pálpebra passar por cima deles
    for x, z, size in ((-.052, .064, .036), (.052, -.052, .0155)):
        d = Vector((x, -math.sqrt(r * r - x * x - z * z), z)).normalized()
        pieces.append(ball(d * r * 1.034, (size, .004, size * 1.06), white, d.to_track_quat('-Y', 'Z').to_euler(), detail=3))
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
    top = join([lid(.80, 2.9, 1.072, '#ecb192'), rim(.80, 1.066, .017, '#22140f')], 'david_lid_' + side)
    under = join([lid(-2.9, -.60, 1.045, '#efb797'), rim(-.60, 1.035, .006, '#e2a88c')], 'david_under_' + side)
    for o in (top, under):
        o.data.transform(turn)
        o.location = at
    return [e, top, under]


SUIT, SHIRT, TIE = '#6d86b3', '#eef5ff', '#45b0ee'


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
    # nó em trapézio: largo em cima, estreito onde a gravata começa
    knot = extrude(rounded([(-.074, .066), (.074, .066), (.036, -.066), (-.036, -.066)], .03), .13, silk, .05, (0, -.372, .868), (-.12, 0, 0))
    lapel = mat('#5a739f', .72, .03, .05, sheen=.3)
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
    return join([_thin(torso, 5200), neck, front, tie, knot, *flaps], 'david_body')


SHOULDER, ELBOW, WRIST = Vector((.74, .02, .50)), Vector((1.0, -.20, .04)), Vector((.46, -1.06, -.06))


def arm(s):
    """Braço em duas partes, com bola no cotovelo: o antebraço levanta para acenar."""
    cloth = mat(SUIT, .72, .03, .05, sheen=.3)
    flip = Vector((s, 1, 1))
    a, b, c = (Vector(p * f for p, f in zip(v, flip)) for v in (SHOULDER, ELBOW, WRIST))
    side = 'l' if s < 0 else 'r'
    upper = melt([tube([a, a.lerp(b, .5) + Vector((s * .06, 0, 0)), b], .205, cloth, [1.15, 1.06, .88])], .035, 6)
    upper.name = 'david_arm_' + side
    way = (c - b).normalized()
    sleeve = melt([tube([b, b.lerp(c, .5), c - way * .10], .2, cloth, [1.02, .95, .84])], .035, 6)
    turn = way.to_track_quat('Z', 'Y').to_euler()
    cuff = puck(c - way * .01, .166, .15, mat(SHIRT, .6, .05, .1), .03, turn)
    fore = join([sleeve, cuff], 'david_fore_' + side)
    return [upper, pivot(fore, b)]


def hand(s):
    skin = mat(SKIN, .5, .12, .3)
    parts = [ball((0, 0, 0), (.155, .17, .095), skin)]
    for x in (-.117, -.040, .040, .117):
        parts.append(tube([(x, -.08, .01), (x * 1.30, -.27, .02), (x * 1.55, -.42 + abs(x) * .55, .0)], .042, skin, [1, .98, .92]))
    parts.append(tube([(-s * .09, .04, 0), (-s * .22, -.05, .0), (-s * .275, -.16, .0)], .046, skin))
    o = melt(parts, .015, 4)
    o.name = 'david_hand_' + ('l' if s < 0 else 'r')
    o.location = (s * .36, -1.20, -.07)
    o.rotation_euler = (0, 0, s * .5)
    return o


def laptop():
    """Visto de trás: quem olha a página vê a tampa."""
    grey = mat('#d9d5ea', 0.3, 0.5, 0, .25)
    dark = mat('#2a2536', 0.35, 0.5, 0.02)
    base = box((0, 0, .05), (1.42, 1.0, .09), grey, .04)
    keys = box((0, .10, .098), (1.22, .48, .02), dark, .008)
    lid = box((0, 0, .39), (1.42, .07, .78), grey, .034)
    screen = box((0, .034, .40), (1.31, .012, .67), mat('#b79bff', .4, 0, 0, glow=1.6), .004)
    logo = text('d.', .34, .02, mat('#8b5cf6', .3, .5, 0, glow=.8), (0, -.043, .39), bevel=.006)
    top = join([lid, screen, logo])
    top.rotation_euler = (.34, 0, 0)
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


HEAD = .94  # a cabeça é grande, de desenho, mas não tanto que esconda os ombros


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
        o.data.transform(Matrix.Scale(HEAD, 4))
        o.location = o.location * HEAD + off + Vector((0, -.04, 2.0))
    return [d, lap, m, p, b, *arms, *hands, *h]
