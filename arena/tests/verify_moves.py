"""Compare the exported GLBs in Blender with the engine's world-space samples.

    MOVE_AUDIT=/tmp/moves.json node tools/bake-moves.cjs
    python tests/verify_moves.py /tmp/moves.json moves
"""
import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile

import bpy

args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
reference = json.loads(Path(args[0]).read_text())
root = Path(args[1] if len(args) > 1 else "moves")
counts = {"lin": 13, "iori": 13, "star": 14, "star2": 14, "zhuge": 13, "cai": 13, "lu": 13}
assert [c["id"] for c in reference] == list(counts)
with ZipFile(root.parent / "Fighter-Clips.zip") as z:
    assert set(z.namelist()) == {"使用说明.md", *(key+".glb" for key in counts)}
    for name in z.namelist():
        assert z.read(name) == (root/name).read_bytes()

for item in reference:
    key = item["id"]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 60
    source = root/(key+".glb")
    assert b"VioletFlame" not in source.read_bytes()
    bpy.ops.import_scene.gltf(filepath=str(source.resolve()), bone_heuristic="BLENDER")
    arm, = [o for o in scene.objects if o.type == "ARMATURE"]
    assert len(bpy.data.actions) == len(item["clips"]) == counts[key]
    animations = arm.animation_data
    tracks = {t.name: t.strips[0].action for t in animations.nla_tracks}
    animations.use_nla = False
    joints = {b.name.replace(":", ""): b for b in arm.pose.bones}
    assert ("HeldProp" in joints) == (key in {"lin", "zhuge"})
    frames = samples = 0
    worst = 0
    for clip in item["clips"]:
        name = clip["name"]
        action = tracks[name]
        assert tuple(round(x) for x in action.frame_range) == (0, len(clip["audit"])-1)
        animations.action = action
        for i, points in enumerate(clip["audit"]):
            scene.frame_set(i)
            frames += 1
            for joint, x, y, z in points:
                actual = arm.matrix_world @ joints[joint].matrix.translation
                delta = math.dist(actual, (x, -z, y))
                assert delta < 0.0001, (name, joint, i, delta)
                worst = max(worst, delta)
                samples += 1
    print(f"{key} · {len(tracks)} actions, {frames} frames, {samples} joints, worst error {1000*worst:.4f} mm", flush=True)
