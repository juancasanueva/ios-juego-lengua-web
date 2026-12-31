"""Renders Eñe for the wordmark in two layers: the body (a letter n) and its virgulilla.

usage: blender -b -P render_logo.py -- <game repo> <output dir>
"""
import sys
from pathlib import Path

game, out = sys.argv[sys.argv.index("--") + 1:][:2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(game) / "tools/blender"))

import bpy
from characters import ene
from kit import camera, light, render, reset, setup_render

for layer in ("body", "tilde"):
    reset()
    ene("happy")
    if "tilde" not in bpy.data.objects:
        raise RuntimeError("the game no longer has a mesh named tilde, so the wordmark cannot be split")
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = (o.name == "tilde") != (layer == "tilde")
    target = (0.02, 0, 1.2)
    setup_render(1024, 1024, 48)
    light("AREA", (-3, -5, 5.5), 420, 4, (1, 0.95, 0.88), target)
    light("AREA", (4, -3, 2.5), 150, 4, (0.85, 0.92, 1), target)
    light("AREA", (1, 5, 4.5), 330, 3, (1, 0.85, 0.65), target)
    camera((0.35, -8, target[2] + 0.35), target, ortho=2.9)
    render(f"{out}/logo_{layer}.png")
