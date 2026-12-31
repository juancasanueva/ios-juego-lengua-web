"""Exports the game's 3D models to GLB. Run through build-assets.sh (Blender headless).

usage: blender -b -P export_models.py -- <game repo> <output dir>
The geometry comes from the game's own scripts (tools/blender), which are only read.
"""
import sys
from pathlib import Path

game, out = sys.argv[sys.argv.index("--") + 1:][:2]
sys.dont_write_bytecode = True  # leave the game repository untouched
sys.path.insert(0, str(Path(game) / "tools/blender"))

import bpy
from characters import MOVING, OUTFITS, blot, ene
from islands import ISLANDS
from kit import merge_static, reset


def pivot(name):
    """Hangs an animated part from an empty: optimising the mesh later cannot move its centre of rotation."""
    part = bpy.data.objects[name]
    part.name = f"{name}_mesh"
    empty = bpy.data.objects.new(name, None)
    empty.location = part.location
    bpy.context.collection.objects.link(empty)
    part.parent = empty
    part.location = (0, 0, 0)


def export(name, moving=()):
    for part in moving:
        pivot(part)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=f"{out}/{name}.glb", export_format="GLB", export_yup=True,
                              export_apply=True, export_animations=False, export_texcoords=False)
    print("EXPORTED", name)


for name, build in ISLANDS.items():
    reset()
    moving = build()
    merge_static(f"{name}_body", moving)
    export(name, moving)

reset()
ene("idle", OUTFITS)
moving = [*MOVING, *(f"outfit_{o}" for o in OUTFITS)]
merge_static("ene_body", moving)
export("ene", moving)

reset()
blot(False)
merge_static("borron_body", [])
export("borron")
