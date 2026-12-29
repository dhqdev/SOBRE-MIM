"""python export_glb.py <pasta> [david] [bonecos]: grava david.glb (ele e a mesa) e bonecos.glb (os 15 personagens).

As partes que se mexem saem como peças próprias, presas ao corpo: "netpet__tail", "netpet__head"...

Depois, para cada um: npx @gltf-transform/cli optimize david.glb public/media/3d/david.glb \\
  --compress meshopt --flatten false --join false --instance false --simplify false --palette false
"""
import sys

import david
import kit
import toys
from kit import Vector, bpy

SCENE = {'desk': 3000, 'laptop': 2500, 'mug': 1800, 'plant': 2500, 'david_body': 21000, 'david_arm': 2600, 'david_fore': 3000, 'david_hand': 2400,
         'david_head': 60000, 'david_eye': 2200, 'david_lid': 1000, 'david_under': 800, 'david_brow': 500}
TOY = 7500


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def lighten(o, ratio):
    if ratio >= 1:
        return
    m = o.modifiers.new('d', 'DECIMATE')
    m.ratio = ratio
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)


def socket(o, name, at=(0, 0, 0), inside=None):
    """Prende a peça em um ponto de giro com nome. A compressão muda o centro das peças, mas não o dos pontos."""
    if o:
        o.name = name + '_peca'
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.name = name
    e.parent = inside
    e.location = at
    if o:
        o.parent = e
        o.location = (0, 0, 0)
    return e


def save(name):
    total = sum(tris(o) for o in bpy.data.objects if o.type == 'MESH')
    print(*(f'{o.name}:{tris(o)}' for o in bpy.data.objects if o.type == 'MESH'))
    print(name, total, 'triângulos')
    bpy.ops.export_scene.gltf(filepath=f'{sys.argv[1]}/{name}.glb', export_format='GLB', export_yup=True, export_apply=True,
                              export_texcoords=False, export_animations=False, export_cameras=False, export_lights=False)


which = sys.argv[2:] or ['david', 'bonecos']

if 'david' in which:
    kit.reset()
    for o in david.scene():
        # a peça já está no lugar; só as que giram guardam o próprio centro
        for m in list(o.modifiers):
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=m.name)
        lighten(o, next(v for k, v in SCENE.items() if o.name.startswith(k)) / tris(o))
        turn, at, name = o.rotation_euler.copy(), o.location.copy(), o.name
        socket(o, name, at).rotation_euler = turn
        o.rotation_euler = (0, 0, 0)
    save('david')

if 'bonecos' in which:
    kit.reset()
    middle = Vector((0, 0, 1.05))
    for slug, build in toys.ALL.items():
        pieces = build()
        parts = {o['part']: o for o in pieces if 'part' in o}
        fixed = [o for o in pieces if 'part' not in o]
        body = kit.pivot(kit.join(fixed), middle) if fixed else None
        ratio = TOY / sum(tris(o) for o in (*parts.values(), body) if o)
        if body:
            lighten(body, ratio)
        root = socket(body, slug)
        place = {name: o.location.copy() for name, o in parts.items()}
        joints = {}
        # primeiro as partes presas ao corpo, depois as presas em outra parte
        for name, o in sorted(parts.items(), key=lambda item: bool(item[1]['inside'])):
            lighten(o, max(ratio, .3) if name.startswith('eye') else ratio)
            inside = o['inside']
            joints[name] = socket(o, f'{slug}__{name}', place[name] - (place[inside] if inside else middle), joints[inside] if inside else root)
    save('bonecos')
