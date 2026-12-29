"""python export_glb.py <saida.glb>: a cena da abertura do site, com cada personagem numa peça só.

Depois: npx @gltf-transform/cli optimize saida.glb public/media/3d/cena.glb --compress meshopt \\
  --flatten false --join false --instance false --simplify false --palette false
"""
import sys

import david
import kit
import toys
from kit import Matrix, Vector, bpy

# Quem aparece na abertura e o limite de faces de cada um.
CAST = {'comandou': 9000, 'meuplanejai': 7000, 'tekvosoft-chat': 7000, 'manutencao-ativos': 6000, 'meta-bot': 8000,
        'winmac': 6000, 'netpet': 8000, 'bubu': 7000, 'flappy-bird-ia': 8000, 'casa-43': 7000}
SCENE = {'desk': 3000, 'laptop': 2500, 'mug': 1800, 'plant': 2500, 'david_body': 6000, 'david_arm': 2500, 'david_hand': 1800,
         'david_head': 26000, 'david_eye': 900}


def lighten(o, limit):
    n = len(o.data.polygons)
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris > limit:
        m = o.modifiers.new('d', 'DECIMATE')
        m.ratio = limit / tris
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)
    print(o.name, n, '->', len(o.data.polygons))


kit.reset()
for o in david.scene():
    # a peça já está no lugar; só as que giram guardam o próprio centro
    for m in list(o.modifiers):
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)
    lighten(o, next(v for k, v in SCENE.items() if o.name.startswith(k)))

for name, limit in CAST.items():
    o = kit.join(toys.ALL[name](), name)
    c = Vector((0, 0, 1.05))
    o.data.transform(Matrix.Translation(-c))
    lighten(o, limit)

bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format='GLB', export_yup=True, export_apply=True,
                          export_texcoords=False, export_animations=False, export_cameras=False, export_lights=False)
