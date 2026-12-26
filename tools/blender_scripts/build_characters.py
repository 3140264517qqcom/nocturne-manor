"""Blender 角色模型：四名可操控角色、八名 NPC 与守夜人。
模型由可被 Three.js 动画驱动的节点组成：Body / Head / ArmL / ArmR / LegL / LegR。
坐标：Blender Z 向上，正面朝 -Y；导出后在 Three.js 中正面朝 +Z。
"""
import bpy
import math
import random
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *


def CM(name, hex_color, metallic=0.0, roughness=0.68, emission=None, strength=0.0, alpha=1.0):
    return mat("C_" + name, hex_color, metallic=metallic, roughness=roughness, emission=emission, emission_strength=strength, alpha=alpha)


def clean_join(objs, name, origin=None):
    objs = [o for o in objs if o is not None and o.name in bpy.data.objects]
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        for md in list(o.modifiers):
            o.modifiers.remove(md)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    if origin is not None:
        bpy.context.scene.cursor.location = origin
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o


def make_legs(cloth, boots, cuff=None, boot_top=0.34, thigh_mat=None, shin_mat=None):
    """Return [LegL, LegR] objects, pivots at hips (±0.115, 0, 0.94)."""
    out = []
    for side, nm in [(-1, "LegL"), (1, "LegR")]:
        x = side * 0.115
        parts = []
        parts.append(cyl_between("thigh", (x, 0, 0.96), (x, 0.01, 0.55), 0.115, thigh_mat or cloth, verts=14, r2=0.085))
        parts.append(sphere("knee", (x, 0.01, 0.55), 0.088, thigh_mat or cloth, scale=(0.9, 0.95, 0.9), segs=12, rings=8))
        parts.append(cyl_between("shin", (x, 0.01, 0.55), (x, 0.02, boot_top), 0.085, shin_mat or cloth, verts=14, r2=0.05))
        parts.append(cyl("bootTop", (x, 0.015, boot_top + 0.02), 0.088, 0.16, boots, verts=14, r2=0.075, bevel_w=0.01))
        parts.append(cyl_between("boot", (x, 0.015, boot_top), (x, 0.01, 0.09), 0.075, boots, verts=14, r2=0.07))
        parts.append(sphere("bootFoot", (x, -0.075, 0.075), 0.1, boots, scale=(0.86, 1.85, 0.75), segs=14, rings=8))
        parts.append(cube("heel", (x, 0.05, 0.03), (0.12, 0.1, 0.06), boots, bevel_w=0))
        if cuff:
            parts.append(torus("cuff", (x, 0.012, boot_top + 0.06), 0.084, 0.022, cuff, major_seg=14, minor_seg=6))
        out.append(clean_join(parts, nm, origin=(x, 0, 0.96)))
    return out


def make_arms(upper, fore, hand, puff=False, rolled=False, glove=None, long_cuff=False, props=None, prop_side=-1):
    """Return [ArmL, ArmR]. props: list of object builders for a held prop attached to ArmL (or prop_side)."""
    out = []
    for side, nm in [(-1, "ArmL"), (1, "ArmR")]:
        sx = side
        sh = (sx * 0.29, 0.0, 1.39)
        el = (sx * 0.34, 0.0, 1.13)
        wr = (sx * 0.315, -0.035, 0.85)
        hd = (sx * 0.31, -0.05, 0.79)
        parts = []
        parts.append(sphere("shoulder", sh, 0.125, upper, scale=(1.0, 0.9, 0.95), segs=14, rings=10))
        if puff:
            parts.append(sphere("puffSleeve", (sx * 0.335, 0.0, 1.29), 0.145, upper, scale=(1.0, 1.0, 1.15), segs=14, rings=10))
            parts.append(cyl_between("upperArm", (sx * 0.32, 0.0, 1.26), el, 0.092, fore, verts=12, r2=0.075))
        else:
            parts.append(cyl_between("upperArm", (sx * 0.30, 0.0, 1.38), el, 0.105, upper, verts=14, r2=0.085))
            parts.append(sphere("elbow", el, 0.086, upper, scale=(0.9, 0.95, 0.9), segs=12, rings=8))
            if rolled:
                parts.append(cyl_between("foreArm", el, wr, 0.08, fore, verts=12, r2=0.064))
                parts.append(torus("rolledCuff", (el[0] + 0.012 * sx, el[1], el[2] - 0.03), 0.083, 0.022, upper, major_seg=14, minor_seg=6))
            elif long_cuff:
                parts.append(cyl_between("foreArm", el, (wr[0], wr[1], wr[2] + 0.07), 0.082, fore, verts=12, r2=0.066))
                parts.append(cyl_between("cuff", (wr[0], wr[1], wr[2] + 0.08), wr, 0.067, upper, verts=12, r2=0.076))
            else:
                parts.append(cyl_between("foreArm", el, wr, 0.08, fore, verts=12, r2=0.062))
        hand_mat = glove or hand
        parts.append(sphere("hand", hd, 0.068, hand_mat, scale=(0.82, 0.95, 1.15), segs=12, rings=8))
        # thumb
        parts.append(sphere("thumb", (hd[0] - sx * 0.035, hd[1] - 0.055, hd[2] + 0.015), 0.028, hand_mat, scale=(1, 1.4, 0.8), segs=8, rings=6))
        # cuff ring for colour
        if long_cuff:
            parts.append(torus("sleeveRing", (wr[0], wr[1], wr[2] + 0.075), 0.07, 0.017, upper, major_seg=14, minor_seg=6))
        if props and side == prop_side:
            parts.extend(props)
        out.append(clean_join(parts, nm, origin=sh))
    return out


def torso_piece(name, z, r1, r2, depth, material, y=0.0, verts=20):
    o = cyl(name, (0, y, z), r1, 0.42, material, r2=r2, verts=verts, bevel_w=0.01)
    o.scale = (1, depth, 1)
    apply_scale(o)
    return o


def make_head(skin, hair, style="short", hair_mat2=None, eye_color=None, lip_color=None, glasses=False,
              hat=None, hat_mat=None, beard=False, gaunt=False, scale=1.0, extras=None, mask=None):
    parts = []
    sk = skin
    parts.append(cyl("neck", (0, 0.0, 1.475), 0.068, 0.18, sk, verts=14, bevel_w=0.01))
    parts.append(sphere("head", (0, -0.015, 1.632), 0.125, sk, scale=(0.90, 1.0, 1.15), segs=22, rings=16))
    parts.append(sphere("jaw", (0, -0.045, 1.565), 0.095, sk, scale=(0.92, 1.0, 0.72), segs=18, rings=12))
    # cheekbones
    for sx in (-1, 1):
        parts.append(sphere("cheek" + str(sx), (sx * 0.063, -0.092, 1.6), 0.042, sk, scale=(1.0, 0.9, 0.8), segs=12, rings=8))
        parts.append(sphere("ear" + str(sx), (sx * 0.118, 0.0, 1.625), 0.031, sk, scale=(0.48, 0.85, 1.3), segs=10, rings=8))
        # eye whites and iris
        parts.append(sphere("eyeWhite" + str(sx), (sx * 0.045, -0.124, 1.648), 0.025, CM("eye_white", "#d8d1c2", roughness=0.5), scale=(1.0, 0.36, 0.65), segs=12, rings=8))
        parts.append(sphere("iris" + str(sx), (sx * 0.045, -0.133, 1.648), 0.014, eye_color or CM("iris", "#30251e", roughness=0.35), scale=(1.0, 0.36, 1.0), segs=10, rings=8))
        parts.append(sphere("pupil" + str(sx), (sx * 0.045, -0.137, 1.648), 0.007, CM("pupil", "#090909", roughness=0.3), scale=(1.0, 0.3, 1.0), segs=8, rings=6))
        parts.append(cube("brow" + str(sx), (sx * 0.047, -0.126, 1.688), (0.058, 0.018, 0.013), hair, rot=(0, -sx * 0.12, 0), bevel_w=0))
        # eyelids line
        parts.append(sphere("lid" + str(sx), (sx * 0.045, -0.124, 1.66), 0.029, sk, scale=(1.0, 0.5, 0.38), segs=12, rings=6))
    parts.append(sphere("noseBridge", (0, -0.122, 1.648), 0.022, sk, scale=(0.65, 1.15, 2.1), segs=10, rings=8))
    parts.append(sphere("noseTip", (0, -0.151, 1.61), 0.033, sk, scale=(0.85, 1.0, 0.85), segs=12, rings=8))
    parts.append(sphere("lipsUpper", (0, -0.128, 1.572), 0.032, lip_color or CM("lip", "#8a5952", roughness=0.6), scale=(1.28, 0.34, 0.34), segs=12, rings=6))
    parts.append(sphere("lipsLower", (0, -0.126, 1.558), 0.028, lip_color or CM("lip", "#8a5952", roughness=0.6), scale=(1.12, 0.38, 0.45), segs=12, rings=6))
    parts.append(sphere("chin", (0, -0.082, 1.515), 0.05, sk, scale=(1.0, 0.9, 0.7), segs=12, rings=8))
    if gaunt:
        for sx in (-1, 1):
            parts.append(sphere("cheekHollow" + str(sx), (sx * 0.075, -0.08, 1.585), 0.024, CM("shadow", "#6f5a4a", roughness=0.85), scale=(1, 0.4, 1.3), segs=8, rings=6))
    if beard:
        bm = hair_mat2 or hair
        parts.append(sphere("beard", (0, -0.055, 1.535), 0.088, bm, scale=(1.0, 1.0, 0.9), segs=14, rings=8, rot=(0.18, 0, 0)))
        parts.append(sphere("chinBeard", (0, -0.085, 1.5), 0.045, bm, scale=(1.0, 0.8, 1.1), segs=10, rings=8))
    # hair
    if style == "short" or style == "bun" or style == "grey_short" or style == "queue":
        parts.append(sphere("hairCap", (0, 0.018, 1.685), 0.135, hair, scale=(0.96, 1.0, 0.96), segs=20, rings=14))
        parts.append(sphere("hairBack", (0, 0.075, 1.6), 0.112, hair, scale=(1.04, 0.72, 1.25), segs=16, rings=12))
        parts.append(sphere("fringe", (0, -0.085, 1.73), 0.095, hair, scale=(1.12, 0.6, 0.45), segs=14, rings=8))
        for sx in (-1, 1):
            parts.append(sphere("sideburn" + str(sx), (sx * 0.105, -0.035, 1.62), 0.037, hair, scale=(0.55, 0.9, 1.5), segs=10, rings=8))
        if style == "bun":
            parts.append(sphere("bun", (0, 0.12, 1.72), 0.085, hair, scale=(1.0, 0.9, 0.95), segs=16, rings=10))
        if style == "queue":
            parts.append(cyl_between("queue", (0, 0.13, 1.62), (0, 0.15, 1.32), 0.045, hair, verts=10, r2=0.02))
            parts.append(sphere("queueTie", (0, 0.145, 1.5), 0.035, CM("ribbon", "#1a1c22", roughness=0.6), segs=8, rings=6))
    elif style == "long":
        parts.append(sphere("hairCap", (0, 0.02, 1.69), 0.14, hair, scale=(1.02, 1.0, 0.98), segs=20, rings=14))
        parts.append(sphere("hairBackBig", (0, 0.095, 1.54), 0.15, hair, scale=(1.04, 0.62, 1.7), segs=18, rings=12))
        for sx in (-1, 1):
            parts.append(sphere("hairSide" + str(sx), (sx * 0.125, -0.01, 1.5), 0.078, hair, scale=(0.62, 0.75, 2.2), segs=14, rings=10, rot=(0, sx * 0.08, 0)))
            parts.append(sphere("hairLock" + str(sx), (sx * 0.14, -0.065, 1.53), 0.045, hair, scale=(0.55, 0.6, 2.2), segs=12, rings=8, rot=(0.1, sx * 0.15, 0)))
        parts.append(sphere("fringeL", (-0.04, -0.095, 1.735), 0.07, hair, scale=(0.9, 0.55, 0.5), segs=12, rings=8, rot=(0, 0.25, 0)))
        parts.append(sphere("fringeR", (0.055, -0.09, 1.73), 0.065, hair, scale=(0.85, 0.5, 0.5), segs=12, rings=8, rot=(0, -0.25, 0)))
    elif style == "messy":
        parts.append(sphere("hairCap", (0, 0.02, 1.69), 0.14, hair, scale=(1.0, 1.0, 1.02), segs=18, rings=12))
        for i, (x, y, z, r) in enumerate([(-0.07, -0.07, 1.77, 0.06), (0.02, -0.095, 1.785, 0.07), (0.09, -0.05, 1.76, 0.055), (0.0, 0.06, 1.8, 0.065)]):
            parts.append(sphere("hairTuft" + str(i), (x, y, z), r, hair, scale=(1, 1, 0.8), segs=10, rings=8))
    # glasses
    if glasses:
        gm = CM("glasses", "#b6945e", metallic=0.9, roughness=0.3)
        for sx in (-1, 1):
            parts.append(torus("glassRim" + str(sx), (sx * 0.047, -0.153, 1.648), 0.038, 0.0065, gm, rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=6))
        parts.append(cube("glassBridge", (0, -0.157, 1.65), (0.03, 0.012, 0.009), gm, bevel_w=0))
        for sx in (-1, 1):
            parts.append(cube("glassArm" + str(sx), (sx * 0.105, -0.08, 1.652), (0.01, 0.14, 0.012), gm, rot=(0, 0, sx * 0.25), bevel_w=0))
    # hats
    if hat == "tricorn":
        hm = hat_mat or CM("hat", "#14161c", roughness=0.65)
        trim = CM("hat_trim", "#b08b4d", metallic=0.7, roughness=0.4)
        brim = cyl("triBrim", (0, 0.0, 1.80), 0.33, 0.045, hm, verts=3, rot=(0, 0, math.radians(180)), bevel_w=0.01, smooth=False)
        brim.scale = (1.0, 1.05, 1.0)
        apply_scale(brim)
        parts.append(brim)
        parts.append(cyl("triCrown", (0, 0.01, 1.88), 0.165, 0.17, hm, r2=0.145, verts=16, bevel_w=0.015))
        parts.append(torus("triBand", (0, 0.01, 1.83), 0.165, 0.024, trim, major_seg=20, minor_seg=6))
        parts.append(sphere("triCockade", (0, -0.16, 1.87), 0.04, CM("cockade", "#8f2331", roughness=0.6), scale=(1, 0.4, 1.2), segs=10, rings=6))
    elif hat == "bicorne":
        hm = hat_mat or CM("hat", "#111319", roughness=0.65)
        crown = sphere("biCrown", (0, 0, 1.84), 0.175, hm, scale=(1.25, 0.85, 0.65), segs=18, rings=12)
        parts.append(crown)
        brim = sphere("biBrim", (0, 0, 1.8), 0.36, hm, scale=(1.35, 0.52, 0.14), segs=22, rings=10)
        parts.append(brim)
        parts.append(torus("biBand", (0, 0, 1.78), 0.175, 0.02, CM("hat_trim", "#b08b4d", metallic=0.8, roughness=0.35), major_seg=22, minor_seg=6))
    elif hat == "flatcap":
        hm = hat_mat or CM("hat", "#3b3028", roughness=0.8)
        parts.append(sphere("cap", (0, 0.0, 1.79), 0.165, hm, scale=(1.12, 1.18, 0.42), segs=18, rings=10))
        parts.append(sphere("capBrim", (0, -0.16, 1.755), 0.12, hm, scale=(1.1, 0.95, 0.18), segs=14, rings=8))
    elif hat == "skullcap":
        hm = hat_mat or CM("hat", "#161617", roughness=0.7)
        parts.append(cyl("skullcap", (0, 0.01, 1.755), 0.112, 0.075, hm, r2=0.088, verts=18, bevel_w=0.01))
    elif hat == "bonnet":
        hm = hat_mat or CM("bonnet", "#d6ccb8", roughness=0.85)
        parts.append(sphere("bonnetBack", (0, 0.09, 1.69), 0.145, hm, scale=(1.1, 0.72, 1.15), segs=18, rings=12))
        parts.append(torus("bonnetRuffle", (0, 0.005, 1.738), 0.128, 0.033, hm, rot=(0.28, 0, 0), major_seg=24, minor_seg=8))
        parts.append(sphere("bonnetTop", (0, 0.02, 1.77), 0.13, hm, scale=(1.08, 1.0, 0.42), segs=18, rings=10))
        parts.append(cube("bonnetRibbon", (0, -0.105, 1.67), (0.26, 0.018, 0.035), CM("ribbon", "#6b8b9a", roughness=0.65), rot=(0.18, 0, 0), bevel_w=0))
    elif hat == "hood":
        hm = hat_mat or CM("robe", "#111014", roughness=0.9)
        parts.append(sphere("hoodOuter", (0, 0.025, 1.66), 0.19, hm, scale=(1.05, 1.02, 1.25), segs=20, rings=14))
        parts.append(cyl("hoodCollar", (0, 0.03, 1.43), 0.25, 0.24, hm, r2=0.16, verts=18, bevel_w=0.02))
    if extras:
        parts.extend(extras)
    o = clean_join(parts, "Head", origin=(0, 0, 1.44))
    return o


def make_body(parts, name="Body"):
    return clean_join(parts, name, origin=(0, 0, 0))


def base_boots(m): return CM("boots", "#211916", roughness=0.55)


def export_character(name):
    for o in bpy.context.scene.objects:
        if o.type == "MESH":
            for poly in o.data.polygons:
                poly.use_smooth = True
    export_asset(name)


# ───────────────────── 四名可操控角色 ─────────────────────

def build_eleonore():
    reset()
    skin = CM("skin_eleonore", "#d3ad91", roughness=0.62)
    hair = CM("hair_eleonore", "#3a251c", roughness=0.72)
    teal = CM("coat_eleonore", "#27494c", roughness=0.86)
    teal_light = CM("bodice_eleonore", "#d7ccb9", roughness=0.8)
    shawl = CM("shawl_eleonore", "#742c31", roughness=0.9)
    apron = CM("apron_eleonore", "#b8ae98", roughness=0.9)
    boots = CM("boots_eleonore", "#26201c", roughness=0.55)
    # legs (hidden under skirt but used for bob)
    make_legs(CM("stocking", "#5d5b55", roughness=0.85), boots, boot_top=0.3)
    # bag in left hand
    bag = [
        cube("medBag", (-0.40, -0.02, 0.55), (0.11, 0.32, 0.28), CM("bag", "#4a2f22", roughness=0.6), rot=(0, 0, 0.06), bevel_w=0.02),
        cube("medBagLatch", (-0.462, -0.02, 0.62), (0.022, 0.11, 0.08), CM("bag_brass", "#b08d52", metallic=0.85, roughness=0.35), bevel_w=0.01),
        torus("medBagHandle", (-0.364, -0.02, 0.81), 0.085, 0.018, CM("bag", "#4a2f22", roughness=0.6), rot=(0, math.radians(90), 0), major_seg=16, minor_seg=6),
        cube("medCrossV", (-0.468, -0.02, 0.55), (0.018, 0.036, 0.1), CM("medRed", "#9c2e32", roughness=0.6), bevel_w=0.005),
        cube("medCrossH", (-0.468, -0.02, 0.55), (0.018, 0.1, 0.036), CM("medRed", "#9c2e32", roughness=0.6), bevel_w=0.005),
    ]
    make_arms(teal, teal, skin, puff=True, props=bag, prop_side=-1)
    body = []
    # skirt
    body.append(cyl("skirt", (0, 0.02, 0.52), 0.45, 1.0, teal, r2=0.22, verts=28, bevel_w=0.01))
    body.append(sphere("bustle", (0, 0.14, 0.98), 0.22, teal, scale=(1.1, 0.7, 0.8), segs=16, rings=10))
    # apron front
    body.append(cube("apron", (0, -0.365, 0.58), (0.34, 0.035, 0.78), apron, rot=(-0.09, 0, 0), bevel_w=0.01))
    body.append(cube("apronWaist", (0, -0.2, 1.02), (0.36, 0.03, 0.065), apron, bevel_w=0.01))
    body.append(torso_piece("bodice", 1.23, 0.17, 0.225, 0.72, teal_light))
    body.append(torso_piece("bodiceTop", 1.37, 0.225, 0.245, 0.72, teal_light))
    # lacing
    for i in range(4):
        body.append(sphere("lace" + str(i), (0, -0.168, 1.14 + i * 0.055), 0.012, CM("lace", "#6f5036", roughness=0.7), segs=6, rings=4))
    # belt
    belt = torus("belt", (0, 0, 1.02), 0.225, 0.032, CM("belt", "#40291e", roughness=0.6), major_seg=24, minor_seg=6)
    belt.scale = (1, 0.72, 1)
    apply_scale(belt)
    body.append(belt)
    body.append(cube("beltBuckle", (0, -0.172, 1.02), (0.06, 0.03, 0.065), CM("buckle", "#b08d52", metallic=0.85, roughness=0.35), bevel_w=0.01))
    # shawl over shoulders
    body.append(sphere("shawlBack", (0, 0.14, 1.35), 0.245, shawl, scale=(1.1, 0.55, 0.5), segs=16, rings=10))
    for sx in (-1, 1):
        body.append(sphere("shawlSide" + str(sx), (sx * 0.235, 0.0, 1.33), 0.1, shawl, scale=(0.65, 1.15, 0.95), segs=12, rings=10))
        body.append(cyl_between("shawlTail" + str(sx), (sx * 0.24, -0.1, 1.27), (sx * 0.19, -0.25, 0.98), 0.055, shawl, verts=10, r2=0.035))
    body.append(sphere("cameo", (0, -0.18, 1.34), 0.04, CM("cameo", "#c8b897", roughness=0.4), scale=(1, 0.4, 1.2), segs=10, rings=6))
    # neck
    make_body(body)
    make_head(skin, hair, style="long", lip_color=CM("lip_eleonore", "#8c4e4f", roughness=0.55), extras=[
        torus("hairRibbon", (0, 0.05, 1.77), 0.12, 0.018, CM("ribbon", "#334a51", roughness=0.65), rot=(0.35, 0, 0), major_seg=20, minor_seg=6),
        sphere("hairPin", (0.09, 0.02, 1.76), 0.03, CM("pin", "#b08d52", metallic=0.85, roughness=0.3), scale=(1.4, 0.4, 0.5), segs=8, rings=6),
    ])
    export_character("char_eleonore")


def build_julien():
    reset()
    skin = CM("skin_julien", "#c69c7e", roughness=0.62)
    hair = CM("hair_julien", "#2a211c", roughness=0.72)
    navy = CM("coat_julien", "#19243a", roughness=0.82)
    navy_dark = CM("coat_dark_julien", "#121a2a", roughness=0.86)
    gold = CM("gold_julien", "#b58f4d", metallic=0.85, roughness=0.35)
    red = CM("sash_julien", "#672026", roughness=0.78)
    white = CM("linen_julien", "#d1c7b4", roughness=0.85)
    boots = CM("boots_julien", "#17171a", roughness=0.45)
    make_legs(CM("breeches_julien", "#26282f", roughness=0.8), boots, cuff=gold, boot_top=0.5)
    make_arms(navy, navy, skin, long_cuff=True)
    body = []
    body.append(sphere("hips", (0, 0.0, 0.98), 0.225, CM("breeches_julien", "#26282f", roughness=0.8), scale=(1.05, 0.75, 0.82), segs=18, rings=12))
    body.append(torso_piece("coatTorso", 1.23, 0.2, 0.265, 0.68, navy))
    # waistcoat panel
    body.append(cube("waistcoat", (0, -0.165, 1.2), (0.25, 0.045, 0.38), white, bevel_w=0.015))
    for i in range(5):
        body.append(sphere("button" + str(i), (0.045, -0.195, 1.08 + i * 0.075), 0.016, gold, segs=8, rings=6))
    # lapels
    for sx in (-1, 1):
        lap = cube("lapel" + str(sx), (sx * 0.155, -0.185, 1.38), (0.085, 0.045, 0.34), navy_dark, rot=(0, 0, -sx * 0.42), bevel_w=0.02)
        body.append(lap)
        body.append(sphere("epaulette" + str(sx), (sx * 0.30, 0.0, 1.47), 0.095, gold, scale=(1.15, 0.85, 0.36), segs=14, rings=8))
        for k in range(5):
            body.append(cyl("fringe" + str(sx) + str(k), (sx * (0.35 + 0.02 * k), -0.07 + k * 0.035, 1.42), 0.014, 0.13, gold, verts=6, bevel_w=0))
    # sash
    sash = torus("sash", (0, 0, 1.04), 0.235, 0.055, red, major_seg=26, minor_seg=8)
    sash.scale = (1, 0.72, 1)
    apply_scale(sash)
    body.append(sash)
    body.append(sphere("sashKnot", (0.2, -0.1, 1.01), 0.075, red, scale=(0.85, 0.7, 1.0), segs=12, rings=8))
    for k in range(2):
        body.append(cyl_between("sashTail" + str(k), (0.2, -0.12, 0.98), (0.22 + k * 0.05, -0.24, 0.66 - k * 0.05), 0.052, red, verts=10, r2=0.03))
    # high collar
    body.append(cyl("collar", (0, 0.01, 1.46), 0.125, 0.13, navy_dark, r2=0.14, verts=20, bevel_w=0.015))
    body.append(cube("cravat", (0, -0.15, 1.4), (0.12, 0.055, 0.14), white, bevel_w=0.015))
    # coat tails
    for sx in (-1, 1):
        body.append(cube("coatTail" + str(sx), (sx * 0.12, 0.15, 0.78), (0.17, 0.075, 0.62), navy, rot=(0.14, 0, sx * 0.06), bevel_w=0.02))
        body.append(sphere("tailButton" + str(sx), (sx * 0.13, 0.21, 0.95), 0.025, gold, scale=(1, 0.5, 1), segs=8, rings=6))
    # sword at left hip (blade sheathed, angled)
    body.append(cyl_between("scabbard", (-0.27, 0.03, 0.96), (-0.35, 0.52, 0.12), 0.036, CM("scabbard", "#1c222b", roughness=0.4, metallic=0.5), verts=10, r2=0.025))
    body.append(cyl_between("swordGrip", (-0.25, -0.02, 1.0), (-0.22, -0.16, 1.14), 0.025, CM("grip", "#3b2a20", roughness=0.7), verts=8))
    body.append(sphere("swordPommel", (-0.215, -0.18, 1.16), 0.045, gold, segs=10, rings=8))
    body.append(torus("swordGuard", (-0.245, -0.055, 1.04), 0.075, 0.02, gold, rot=(0.8, 0.1, 0), major_seg=16, minor_seg=6))
    body.append(cube("swordGuardBar", (-0.245, -0.055, 1.045), (0.19, 0.035, 0.035), gold, rot=(0, 0.2, 0.72), bevel_w=0.01))
    make_body(body)
    make_head(skin, hair, style="queue", glasses=False, lip_color=CM("lip_julien", "#7b5551", roughness=0.6), extras=[
        sphere("beautyMark", (0.068, -0.118, 1.602), 0.011, hair, scale=(1, 0.3, 1.2), segs=6, rings=4)
    ], hat="tricorn", hat_mat=CM("tricorn", "#141820", roughness=0.62))
    export_character("char_julien")


def build_seraphine():
    reset()
    skin = CM("skin_seraphine", "#d7b29a", roughness=0.56)
    hair = CM("hair_seraphine", "#2a1a21", roughness=0.64)
    crimson = CM("gown_seraphine", "#651a26", roughness=0.82)
    crimson_dark = CM("gown_dark_seraphine", "#3f101b", roughness=0.85)
    black = CM("lace_seraphine", "#16151b", roughness=0.8)
    gold = CM("gold_seraphine", "#bf9953", metallic=0.9, roughness=0.3)
    blue = CM("cloak_seraphine", "#203853", roughness=0.86)
    boots = CM("boots", "#1e1718", roughness=0.55)
    make_legs(CM("stocking", "#5a242d", roughness=0.8), boots, boot_top=0.3)
    # black gloves, fan in left hand
    glove = CM("glove_seraphine", "#1b1a1f", roughness=0.52)
    fan = [
        cyl_between("fanStick1", (-0.29, -0.16, 0.83), (-0.57, -0.25, 1.04), 0.013, gold, verts=6),
        cyl_between("fanStick2", (-0.29, -0.16, 0.83), (-0.54, -0.23, 0.95), 0.013, gold, verts=6),
        mesh_obj("fanLeaf", [(-0.29, -0.16, 0.83), (-0.57, -0.25, 1.04), (-0.54, -0.23, 0.95)], [(0, 1, 2)], black),
    ]
    make_arms(crimson, black, skin, puff=True, glove=glove, props=fan, prop_side=-1)
    body = []
    # big layered opera skirt
    body.append(cyl("skirtLower", (0, 0.04, 0.5), 0.56, 1.04, crimson, r2=0.27, verts=32, bevel_w=0.01))
    body.append(cyl("skirtOver1", (0, 0.05, 0.68), 0.5, 0.6, crimson_dark, r2=0.25, verts=28, bevel_w=0.01))
    body.append(sphere("bustle", (0, 0.2, 1.02), 0.32, crimson, scale=(1.2, 0.85, 0.76), segs=20, rings=12))
    # gold hem and front split drapes
    hem = torus("skirtHem", (0, 0.04, 0.06), 0.55, 0.028, gold, major_seg=40, minor_seg=6)
    hem.scale = (1, 0.94, 1)
    apply_scale(hem)
    body.append(hem)
    for sx in (-1, 1):
        body.append(cyl_between("overskirt" + str(sx), (sx * 0.18, -0.15, 1.0), (sx * 0.33, -0.36, 0.12), 0.11, crimson_dark, verts=12, r2=0.16))
        body.append(cyl_between("skirtTrim" + str(sx), (sx * 0.2, -0.22, 1.0), (sx * 0.35, -0.44, 0.12), 0.032, gold, verts=8))
    body.append(cube("frontPanel", (0, -0.365, 0.56), (0.29, 0.04, 0.88), crimson_dark, rot=(-0.08, 0, 0), bevel_w=0.015))
    # black lace bodice
    body.append(torso_piece("bodice", 1.22, 0.17, 0.235, 0.7, black))
    body.append(torso_piece("bodiceSheer", 1.38, 0.235, 0.25, 0.7, crimson_dark))
    # corset lacing gold
    for i in range(5):
        body.append(sphere("lace" + str(i), (0, -0.17, 1.1 + i * 0.055), 0.011, gold, segs=6, rings=4))
    # off-shoulder neckline trim
    neckline = torus("neckline", (0, 0, 1.43), 0.165, 0.035, gold, major_seg=24, minor_seg=6)
    neckline.scale = (1.1, 0.72, 1)
    apply_scale(neckline)
    body.append(neckline)
    # blue cloak / capelet draped from shoulders and trailing behind
    body.append(sphere("cloakBack", (0, 0.17, 1.28), 0.3, blue, scale=(1.15, 0.62, 0.9), segs=20, rings=12))
    for sx in (-1, 1):
        body.append(cyl_between("cloakSide" + str(sx), (sx * 0.26, 0.1, 1.34), (sx * 0.44, 0.36, 0.28), 0.16, blue, verts=14, r2=0.24))
        body.append(sphere("cloakShoulder" + str(sx), (sx * 0.28, 0.0, 1.38), 0.12, blue, scale=(1.0, 0.9, 0.7), segs=14, rings=10))
    body.append(cyl_between("cloakTrain", (0, 0.25, 1.1), (0, 0.55, 0.1), 0.3, blue, verts=18, r2=0.42))
    # brooch
    body.append(torus("broochRim", (0, -0.185, 1.33), 0.045, 0.012, gold, rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=6))
    body.append(sphere("broochGem", (0, -0.19, 1.33), 0.036, CM("gem", "#7e182b", roughness=0.25, metallic=0.2), scale=(1, 0.35, 1.15), segs=12, rings=8))
    # belt/ribbon at waist
    ribbon = torus("ribbonWaist", (0, 0, 1.03), 0.22, 0.03, blue, major_seg=24, minor_seg=6)
    ribbon.scale = (1, 0.72, 1)
    apply_scale(ribbon)
    body.append(ribbon)
    body.append(sphere("ribbonBowL", (-0.12, 0.19, 1.0), 0.08, blue, scale=(1.3, 0.5, 0.8), segs=10, rings=8))
    body.append(sphere("ribbonBowR", (0.12, 0.19, 1.0), 0.08, blue, scale=(1.3, 0.5, 0.8), segs=10, rings=8))
    make_body(body)
    make_head(skin, hair, style="long", eye_color=CM("iris_seraphine", "#432f2a", roughness=0.35), lip_color=CM("lip_seraphine", "#8d263c", roughness=0.4), extras=[
        sphere("hairFlower", (0.105, -0.04, 1.785), 0.055, CM("flower", "#9f2a38", roughness=0.65), scale=(1, 0.55, 1), segs=12, rings=8),
        sphere("hairFlowerCenter", (0.105, -0.072, 1.785), 0.025, gold, scale=(1, 0.45, 1), segs=8, rings=6),
        torus("hairBand", (0, 0.03, 1.725), 0.14, 0.015, gold, rot=(0.25, 0, 0), major_seg=22, minor_seg=6),
        # earrings
        sphere("earringL", (-0.125, -0.012, 1.58), 0.022, gold, scale=(0.6, 0.5, 1.8), segs=8, rings=6),
        sphere("earringR", (0.125, -0.012, 1.58), 0.022, gold, scale=(0.6, 0.5, 1.8), segs=8, rings=6),
    ])
    export_character("char_seraphine")


def build_isaac():
    reset()
    skin = CM("skin_isaac", "#c7a183", roughness=0.64)
    hair = CM("hair_isaac", "#665c51", roughness=0.78)
    shirt = CM("shirt_isaac", "#b6ab96", roughness=0.86)
    vest = CM("vest_isaac", "#373a37", roughness=0.82)
    apron = CM("apron_isaac", "#4b3524", roughness=0.72)
    trousers = CM("trousers_isaac", "#2b2c30", roughness=0.85)
    boots = CM("boots_isaac", "#2a1d16", roughness=0.58)
    brass = CM("brass_isaac", "#b38b4c", metallic=0.85, roughness=0.34)
    make_legs(trousers, boots, boot_top=0.35)
    # rolled sleeves: upper = shirt, fore = skin
    # held pocket watch / tool in left hand
    watch = [
        torus("watchCase", (-0.31, -0.09, 0.72), 0.06, 0.016, brass, rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=6),
        cyl("watchFace", (-0.31, -0.095, 0.72), 0.052, 0.012, CM("watchface", "#cdbf9c", roughness=0.5), rot=(math.radians(90), 0, 0), verts=18, bevel_w=0),
        torus("watchChain", (-0.3, -0.05, 0.8), 0.06, 0.011, brass, rot=(math.radians(70), 0.2, 0), major_seg=16, minor_seg=5),
    ]
    make_arms(shirt, skin, skin, rolled=True, props=watch, prop_side=-1)
    body = []
    body.append(sphere("hips", (0, 0, 0.98), 0.225, trousers, scale=(1.08, 0.76, 0.82), segs=18, rings=12))
    body.append(torso_piece("shirtTorso", 1.23, 0.22, 0.265, 0.7, shirt))
    body.append(cube("vestFront", (0, -0.17, 1.22), (0.33, 0.05, 0.4), vest, bevel_w=0.02))
    for sx in (-1, 1):
        body.append(cube("vestSide" + str(sx), (sx * 0.19, -0.12, 1.22), (0.11, 0.07, 0.4), vest, rot=(0, 0, -sx * 0.2), bevel_w=0.02))
    for i in range(4):
        body.append(sphere("vestButton" + str(i), (0.035, -0.202, 1.1 + i * 0.07), 0.017, brass, segs=8, rings=6))
    # leather apron: bib + waist apron skirt
    body.append(cube("apronBib", (0, -0.207, 1.3), (0.34, 0.035, 0.34), apron, bevel_w=0.015))
    body.append(cube("apronSkirt", (0, -0.255, 0.77), (0.42, 0.035, 0.6), apron, rot=(-0.12, 0, 0), bevel_w=0.015))
    for sx in (-1, 1):
        body.append(cyl_between("apronStrap" + str(sx), (sx * 0.145, -0.2, 1.46), (sx * 0.155, 0.06, 1.45), 0.022, apron, verts=8))
    # tool belt
    belt = torus("toolBelt", (0, 0, 1.03), 0.24, 0.036, CM("belt_isaac", "#2b1d14", roughness=0.6), major_seg=26, minor_seg=6)
    belt.scale = (1, 0.74, 1)
    apply_scale(belt)
    body.append(belt)
    body.append(cube("beltBuckle", (0, -0.185, 1.03), (0.07, 0.035, 0.075), brass, bevel_w=0.015))
    # pouches and tools
    body.append(cube("pouch", (0.255, -0.1, 0.92), (0.11, 0.09, 0.18), CM("pouch", "#513524", roughness=0.65), rot=(0, 0, 0.1), bevel_w=0.025))
    body.append(sphere("pouchFlap", (0.255, -0.155, 0.975), 0.018, brass, segs=8, rings=6))
    for i, x in enumerate((-0.15, -0.05, 0.05)):
        body.append(cyl_between("tool" + str(i), (x, -0.21, 1.02), (x - 0.02, -0.24, 1.2 + i * 0.03), 0.013, CM("toolmetal", "#848b8d", metallic=0.8, roughness=0.35), verts=6))
        body.append(cyl("toolHandle" + str(i), (x, -0.205, 1.04), 0.023, 0.13, CM("toolwood", "#5e442d", roughness=0.65), verts=8, bevel_w=0.01))
    # watch chain on vest
    for i in range(5):
        a = -0.7 + i * 0.35
        body.append(sphere("chainBead" + str(i), (0.13 + 0.035 * math.cos(a), -0.207, 1.26 - 0.03 * math.sin(a)), 0.012, brass, segs=6, rings=4))
    # neckerchief
    body.append(cube("scarf", (0, -0.135, 1.435), (0.17, 0.055, 0.08), CM("scarf", "#6c2d2c", roughness=0.8), bevel_w=0.02))
    make_body(body)
    make_head(skin, hair, style="short", glasses=True, beard=True, hair_mat2=CM("stubble", "#756657", roughness=0.9), lip_color=CM("lip_isaac", "#80584e", roughness=0.6), extras=[
        cube("eyebrowScar", (-0.062, -0.13, 1.696), (0.06, 0.018, 0.018), CM("scar", "#8a6a5a", roughness=0.8), rot=(0, 0.42, 0), bevel_w=0),
    ], hat="flatcap", hat_mat=CM("cap_isaac", "#3a2f26", roughness=0.82))
    export_character("char_isaac")


# ───────────────────── NPC ─────────────────────

def build_mathilde():
    reset()
    skin = CM("skin_mathilde", "#cdb09a", roughness=0.64)
    hair = CM("hair_mathilde", "#a6a196", roughness=0.75)
    dress = CM("dress_mathilde", "#26262b", roughness=0.86)
    dress2 = CM("dress_mathilde2", "#35333a", roughness=0.85)
    white = CM("collar_mathilde", "#cfc7b6", roughness=0.82)
    grey = CM("shawl_mathilde", "#494a4e", roughness=0.88)
    silver = CM("silver_mathilde", "#aab2b4", metallic=0.8, roughness=0.35)
    make_legs(CM("stocking", "#333333", roughness=0.85), CM("boots", "#1b1918", roughness=0.55), boot_top=0.3)
    keys = [
        torus("keyRing", (-0.33, -0.12, 0.72), 0.06, 0.012, silver, rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=6),
        cyl("key1", (-0.36, -0.13, 0.66), 0.014, 0.13, silver, verts=8, bevel_w=0),
        cyl("key2", (-0.30, -0.13, 0.65), 0.013, 0.11, silver, verts=8, bevel_w=0, rot=(0, 0.2, 0)),
        cube("keyBit1", (-0.385, -0.13, 0.61), (0.035, 0.02, 0.03), silver, bevel_w=0),
    ]
    make_arms(dress, dress, skin, puff=False, long_cuff=True, props=keys, prop_side=-1)
    body = []
    body.append(cyl("skirt", (0, 0.02, 0.52), 0.44, 1.0, dress, r2=0.23, verts=28, bevel_w=0.01))
    body.append(sphere("bustle", (0, 0.14, 0.98), 0.21, dress, scale=(1.08, 0.7, 0.8), segs=16, rings=10))
    body.append(torso_piece("bodice", 1.23, 0.19, 0.235, 0.7, dress2))
    body.append(torso_piece("bodiceTop", 1.37, 0.235, 0.25, 0.7, dress2))
    body.append(cube("apronFront", (0, -0.35, 0.58), (0.36, 0.035, 0.8), CM("apron_mathilde", "#7a7876", roughness=0.88), rot=(-0.09, 0, 0), bevel_w=0.01))
    # white collar and brooch
    collar = torus("collar", (0, 0, 1.44), 0.115, 0.03, white, major_seg=20, minor_seg=6)
    collar.scale = (1, 0.8, 1)
    apply_scale(collar)
    body.append(collar)
    body.append(cube("collarTab", (0, -0.12, 1.4), (0.13, 0.035, 0.13), white, bevel_w=0.02))
    body.append(sphere("brooch", (0, -0.155, 1.35), 0.04, CM("brooch_mathilde", "#746a58", metallic=0.6, roughness=0.4), scale=(1, 0.35, 1.2), segs=10, rings=6))
    # grey shawl
    body.append(sphere("shawlBack", (0, 0.14, 1.32), 0.265, grey, scale=(1.16, 0.55, 0.55), segs=18, rings=10))
    for sx in (-1, 1):
        body.append(sphere("shawlSide" + str(sx), (sx * 0.255, 0.0, 1.3), 0.105, grey, scale=(0.7, 1.2, 0.95), segs=12, rings=8))
        body.append(cyl_between("shawlTail" + str(sx), (sx * 0.26, 0.02, 1.26), (sx * 0.31, 0.08, 0.82), 0.07, grey, verts=10, r2=0.04))
    # chatelaine at waist
    belt = torus("belt", (0, 0, 1.03), 0.235, 0.025, CM("belt_mathilde", "#141416", roughness=0.6), major_seg=24, minor_seg=6)
    belt.scale = (1, 0.74, 1); apply_scale(belt); body.append(belt)
    for k in range(3):
        body.append(torus("chatKey" + str(k), (0.2 + k * 0.035, -0.2, 0.94 - k * 0.02), 0.035, 0.01, silver, rot=(math.radians(90), 0.2, 0), major_seg=12, minor_seg=5))
    make_body(body)
    make_head(skin, hair, style="bun", gaunt=True, lip_color=CM("lip_mathilde", "#7b5653", roughness=0.65))
    export_character("char_mathilde")


def build_priest():
    reset()
    skin = CM("skin_priest", "#c8a98f", roughness=0.64)
    hair = CM("hair_priest", "#9c9a92", roughness=0.78)
    cassock = CM("cassock", "#18181d", roughness=0.86)
    white = CM("collar_priest", "#d5cfbf", roughness=0.8)
    gold = CM("cross_priest", "#c3a05a", metallic=0.9, roughness=0.3)
    shoes = CM("shoes", "#191716", roughness=0.5)
    make_legs(cassock, shoes, boot_top=0.22)
    bible = [
        cube("bible", (-0.36, -0.07, 0.76), (0.085, 0.26, 0.32), CM("bible", "#2e1f1e", roughness=0.7), rot=(0, 0, 0.05), bevel_w=0.015),
        cube("biblePages", (-0.405, -0.075, 0.76), (0.035, 0.24, 0.29), CM("pages", "#c6b99d", roughness=0.9), rot=(0, 0, 0.05), bevel_w=0.005),
        cube("bibleCrossV", (-0.36, -0.205, 0.78), (0.025, 0.02, 0.16), gold, bevel_w=0.004),
        cube("bibleCrossH", (-0.36, -0.205, 0.8), (0.09, 0.02, 0.025), gold, bevel_w=0.004),
    ]
    make_arms(cassock, cassock, skin, long_cuff=True, props=bible, prop_side=-1)
    body = []
    body.append(cyl("cassockSkirt", (0, 0.02, 0.5), 0.4, 1.03, cassock, r2=0.23, verts=28, bevel_w=0.01))
    body.append(torso_piece("cassockTorso", 1.23, 0.22, 0.27, 0.72, cassock))
    # buttoned front
    for i in range(9):
        body.append(sphere("button" + str(i), (0.0, -0.19, 0.72 + i * 0.08), 0.014, CM("cassockButton", "#34323a", roughness=0.6), segs=6, rings=4))
    # sash / fascia
    body.append(torus("fascia", (0, 0, 1.03), 0.24, 0.04, CM("sash_priest", "#26232a", roughness=0.8), major_seg=24, minor_seg=6))
    # white collar
    body.append(cube("collarTab", (0, -0.157, 1.45), (0.14, 0.035, 0.085), white, bevel_w=0.02))
    collar = torus("collarRing", (0, 0, 1.47), 0.115, 0.026, white, major_seg=20, minor_seg=6)
    collar.scale = (1, 0.82, 1); apply_scale(collar); body.append(collar)
    # pectoral cross
    chain = torus("crossChain", (0, -0.055, 1.34), 0.19, 0.011, gold, rot=(0.55, 0, 0), major_seg=22, minor_seg=5)
    body.append(chain)
    body.append(cube("pecCrossV", (0, -0.215, 1.13), (0.035, 0.03, 0.22), gold, bevel_w=0.008))
    body.append(cube("pecCrossH", (0, -0.215, 1.19), (0.15, 0.03, 0.035), gold, bevel_w=0.008))
    make_body(body)
    make_head(skin, hair, style="short", glasses=False, gaunt=True, lip_color=CM("lip_priest", "#805f55", roughness=0.65), hat="skullcap", hat_mat=CM("skullcap", "#161619", roughness=0.7))
    export_character("char_priest")


def build_doctor():
    reset()
    skin = CM("skin_doctor", "#c9a588", roughness=0.66)
    hair = CM("hair_doctor", "#9b968b", roughness=0.78)
    coat = CM("coat_doctor", "#3d3028", roughness=0.82)
    vest = CM("vest_doctor", "#79603d", roughness=0.82)
    white = CM("cravat_doctor", "#c9c0ad", roughness=0.85)
    trousers = CM("trousers_doctor", "#2e2b2a", roughness=0.85)
    boots = CM("boots_doctor", "#241b17", roughness=0.52)
    make_legs(trousers, boots, boot_top=0.33)
    bag = [
        cube("docBag", (-0.4, -0.02, 0.55), (0.11, 0.34, 0.28), CM("docBag", "#2f231d", roughness=0.55), bevel_w=0.025),
        cube("docBagLatch", (-0.462, -0.02, 0.63), (0.022, 0.09, 0.07), CM("bag_brass", "#b08d52", metallic=0.85, roughness=0.35), bevel_w=0.01),
        torus("docBagHandle", (-0.36, -0.02, 0.81), 0.09, 0.02, CM("docBag", "#2f231d", roughness=0.55), rot=(0, math.radians(90), 0), major_seg=16, minor_seg=6),
        cube("docBottle", (-0.461, 0.09, 0.735), (0.03, 0.055, 0.1), CM("docBottle", "#3e5b4c", roughness=0.3), bevel_w=0.012),
    ]
    make_arms(coat, coat, skin, long_cuff=True, props=bag, prop_side=-1)
    body = []
    body.append(sphere("hips", (0, 0, 0.98), 0.225, trousers, scale=(1.05, 0.75, 0.82), segs=18, rings=12))
    body.append(torso_piece("coatTorso", 1.23, 0.215, 0.265, 0.7, coat))
    # open coat showing waistcoat
    body.append(cube("vest", (0, -0.168, 1.22), (0.23, 0.045, 0.4), vest, bevel_w=0.015))
    for sx in (-1, 1):
        body.append(cube("lapel" + str(sx), (sx * 0.14, -0.185, 1.38), (0.075, 0.04, 0.32), coat, rot=(0, 0, -sx * 0.38), bevel_w=0.02))
        body.append(cube("coatTail" + str(sx), (sx * 0.125, 0.15, 0.76), (0.17, 0.075, 0.62), coat, rot=(0.13, 0, sx * 0.05), bevel_w=0.02))
    for i in range(4):
        body.append(sphere("button" + str(i), (0.035, -0.192, 1.08 + i * 0.07), 0.016, CM("button_doctor", "#a58c5d", metallic=0.7, roughness=0.4), segs=8, rings=6))
    body.append(cube("cravat", (0, -0.15, 1.4), (0.13, 0.055, 0.12), white, bevel_w=0.02))
    body.append(sphere("cravatKnot", (0, -0.175, 1.4), 0.045, white, scale=(1, 0.6, 0.8), segs=10, rings=6))
    make_body(body)
    make_head(skin, hair, style="short", glasses=True, gaunt=True, lip_color=CM("lip_doctor", "#7d5950", roughness=0.65))
    export_character("char_doctor")


def build_rose():
    reset()
    skin = CM("skin_rose", "#d7b49c", roughness=0.6)
    hair = CM("hair_rose", "#6a3b2c", roughness=0.7)
    dress = CM("dress_rose", "#4a5e70", roughness=0.88)
    apron = CM("apron_rose", "#c7beab", roughness=0.9)
    cap = CM("cap_rose", "#d7cebd", roughness=0.88)
    boots = CM("boots_rose", "#33241c", roughness=0.65)
    make_legs(CM("stocking_rose", "#b7ad9b", roughness=0.85), boots, boot_top=0.2)
    make_arms(dress, dress, skin, puff=True, long_cuff=False)
    body = []
    body.append(cyl("skirt", (0, 0.02, 0.52), 0.4, 1.0, dress, r2=0.2, verts=26, bevel_w=0.01))
    body.append(sphere("bustleSmall", (0, 0.12, 0.98), 0.18, dress, scale=(1.03, 0.65, 0.78), segs=14, rings=10))
    body.append(torso_piece("bodice", 1.22, 0.165, 0.21, 0.7, dress))
    body.append(cube("apronBib", (0, -0.165, 1.27), (0.26, 0.035, 0.29), apron, bevel_w=0.015))
    body.append(cube("apronSkirt", (0, -0.335, 0.6), (0.4, 0.035, 0.82), apron, rot=(-0.1, 0, 0), bevel_w=0.01))
    for sx in (-1, 1):
        body.append(cyl_between("apronTie" + str(sx), (sx * 0.12, -0.18, 1.4), (sx * 0.15, 0.03, 1.44), 0.022, apron, verts=8))
        body.append(sphere("apronBow" + str(sx), (sx * 0.11, 0.17, 1.03), 0.065, apron, scale=(1.25, 0.45, 0.8), segs=10, rings=8))
    waist_tie = torus("waistTie", (0, 0, 1.03), 0.21, 0.028, apron, major_seg=24, minor_seg=6)
    waist_tie.scale = (1, 0.73, 1)
    apply_scale(waist_tie)
    body.append(waist_tie)
    # small cross pendant
    body.append(torus("pendantChain", (0, -0.1, 1.36), 0.11, 0.008, CM("chain_rose", "#b9a676", metallic=0.7, roughness=0.4), rot=(0.45, 0, 0), major_seg=18, minor_seg=5))
    body.append(sphere("pendant", (0, -0.185, 1.26), 0.03, CM("pendant_rose", "#b59a65", metallic=0.7, roughness=0.4), scale=(1, 0.35, 1.3), segs=10, rings=6))
    make_body(body)
    make_head(skin, hair, style="bun", lip_color=CM("lip_rose", "#985b58", roughness=0.6), extras=[
        sphere("braid", (0.125, -0.025, 1.48), 0.05, hair, scale=(0.58, 0.62, 2.4), segs=12, rings=8, rot=(-0.1, 0.1, 0)),
        sphere("braidEnd", (0.13, -0.06, 1.23), 0.04, hair, scale=(0.6, 0.6, 1.4), segs=10, rings=8),
        torus("braidTie", (0.13, -0.055, 1.3), 0.038, 0.012, CM("ribbon_rose", "#7c4e4d", roughness=0.6), major_seg=12, minor_seg=5),
    ], hat="bonnet", hat_mat=cap)
    export_character("char_rose")


def build_pierre():
    reset()
    skin = CM("skin_pierre", "#d7b497", roughness=0.62)
    hair = CM("hair_pierre", "#65442f", roughness=0.75)
    shirt = CM("shirt_pierre", "#9f927a", roughness=0.9)
    vest = CM("vest_pierre", "#4a3c2f", roughness=0.86)
    trousers = CM("trousers_pierre", "#5d4a37", roughness=0.88)
    cap = CM("cap_pierre", "#384649", roughness=0.86)
    shoes = CM("shoes_pierre", "#2a2019", roughness=0.65)
    make_legs(trousers, shoes, boot_top=0.26)
    chalk_prop = [
        cube("chalk", (-0.315, -0.09, 0.74), (0.035, 0.04, 0.14), CM("chalk", "#d9d2c0", roughness=0.95), rot=(0, 0.2, 0), bevel_w=0.008),
    ]
    make_arms(shirt, shirt, skin, rolled=True, props=chalk_prop, prop_side=-1)
    body = []
    body.append(sphere("hips", (0, 0, 0.96), 0.215, trousers, scale=(1.02, 0.74, 0.82), segs=16, rings=10))
    body.append(torso_piece("shirtTorso", 1.22, 0.2, 0.235, 0.7, shirt))
    body.append(cube("vestFront", (0, -0.16, 1.22), (0.28, 0.045, 0.36), vest, bevel_w=0.02))
    for sx in (-1, 1):
        body.append(cube("strap" + str(sx), (sx * 0.11, -0.185, 1.3), (0.045, 0.03, 0.38), vest, rot=(0, 0, -sx * 0.06), bevel_w=0.01))
        # patches
        body.append(cube("patch" + str(sx), (sx * 0.1, -0.198, 1.1), (0.09, 0.016, 0.09), CM("patch_pierre", "#756245", roughness=0.9), rot=(0, 0, sx * 0.4), bevel_w=0.01))
    for i in range(3):
        body.append(sphere("button" + str(i), (0.04, -0.186, 1.12 + i * 0.07), 0.013, CM("button_pierre", "#967b52", metallic=0.5, roughness=0.5), segs=6, rings=4))
    body.append(cube("neckerchief", (0, -0.13, 1.425), (0.14, 0.045, 0.07), CM("scarf_pierre", "#7e3830", roughness=0.85), bevel_w=0.02))
    make_body(body)
    make_head(skin, hair, style="messy", lip_color=CM("lip_pierre", "#8d6156", roughness=0.62), extras=[
        sphere("dirtCheek", (0.065, -0.1, 1.58), 0.03, CM("dirt", "#8e755b", roughness=0.95), scale=(0.9, 0.35, 0.55), segs=8, rings=6),
    ], hat="flatcap", hat_mat=cap)
    export_character("char_pierre")


def build_camille():
    reset()
    skin = CM("skin_camille", "#e2cbbd", roughness=0.55)
    hair = CM("hair_camille", "#2f2422", roughness=0.66)
    gown = CM("gown_camille", "#d8d1c4", roughness=0.86)
    gown2 = CM("gown_camille2", "#bdb5a7", roughness=0.88)
    blue = CM("ribbon_camille", "#3b5e7a", roughness=0.65)
    white = CM("white_camille", "#e5dfd2", roughness=0.85)
    make_legs(skin, skin, boot_top=0.2)  # bare feet; hidden by gown
    make_arms(gown, gown, skin, puff=True, long_cuff=True)
    body = []
    body.append(cyl("gownSkirt", (0, 0.03, 0.52), 0.39, 1.02, gown, r2=0.2, verts=28, bevel_w=0.01))
    body.append(cyl("gownOver", (0, 0.03, 0.66), 0.35, 0.65, gown2, r2=0.2, verts=24, bevel_w=0.01))
    # loose shift folds
    for k in range(4):
        body.append(cyl_between("fold" + str(k), (-0.28 + k * 0.19, -0.22, 0.95), (-0.34 + k * 0.232, -0.3, 0.1), 0.05, gown2, verts=8, r2=0.035))
    body.append(torso_piece("gownBodice", 1.22, 0.16, 0.215, 0.7, gown))
    body.append(torso_piece("gownTop", 1.36, 0.215, 0.235, 0.7, white))
    # square neckline and ribbon at waist
    body.append(cube("neckInsert", (0, -0.15, 1.39), (0.17, 0.04, 0.14), skin, bevel_w=0.02))
    waist = torus("waistRibbon", (0, 0, 1.03), 0.205, 0.032, blue, major_seg=24, minor_seg=6)
    waist.scale = (1, 0.73, 1); apply_scale(waist); body.append(waist)
    for sx in (-1, 1):
        body.append(cyl_between("ribbonTail" + str(sx), (sx * 0.045, -0.17, 1.0), (sx * 0.12, -0.26, 0.72), 0.035, blue, verts=10, r2=0.025))
    body.append(sphere("ribbonBow", (0, -0.17, 1.03), 0.06, blue, scale=(1.5, 0.5, 0.85), segs=12, rings=8))
    # sheer shawl (semi-transparent)
    shawl = CM("shawl_camille", "#c9d4d6", roughness=0.8, alpha=0.55)
    body.append(sphere("sheerShawl", (0, 0.12, 1.34), 0.26, shawl, scale=(1.15, 0.6, 0.45), segs=16, rings=10))
    for sx in (-1, 1):
        body.append(cyl_between("sheerTail" + str(sx), (sx * 0.24, 0.03, 1.3), (sx * 0.34, -0.13, 0.78), 0.07, shawl, verts=10, r2=0.035))
    make_body(body)
    make_head(skin, hair, style="long", lip_color=CM("lip_camille", "#9a6766", roughness=0.55), eye_color=CM("iris_camille", "#40474d", roughness=0.35), extras=[
        torus("blueHairRibbon", (0, 0.04, 1.75), 0.13, 0.02, blue, rot=(0.35, 0, 0), major_seg=22, minor_seg=6),
        sphere("blueRibbonTail", (0.13, 0.08, 1.63), 0.045, blue, scale=(0.5, 0.45, 2.0), segs=10, rings=8, rot=(0.1, 0.2, 0)),
    ])
    export_character("char_camille")


def build_mercier():
    reset()
    skin = CM("skin_mercier", "#c7a489", roughness=0.64)
    hair = CM("hair_mercier", "#3b3530", roughness=0.76)
    cloak = CM("cloak_mercier", "#1f2126", roughness=0.86)
    coat = CM("coat_mercier", "#2c2d34", roughness=0.82)
    gold = CM("gold_mercier", "#b39152", metallic=0.88, roughness=0.32)
    red = CM("sash_mercier", "#652029", roughness=0.82)
    boots = CM("boots_mercier", "#18191c", roughness=0.48)
    make_legs(CM("breeches_mercier", "#2a2b30", roughness=0.8), boots, cuff=gold, boot_top=0.46)
    make_arms(coat, coat, skin, long_cuff=True)
    body = []
    body.append(sphere("hips", (0, 0, 0.98), 0.23, CM("breeches_mercier", "#2a2b30", roughness=0.8), scale=(1.04, 0.76, 0.82), segs=18, rings=12))
    body.append(torso_piece("coatTorso", 1.23, 0.23, 0.285, 0.72, coat))
    body.append(cube("waistcoat", (0, -0.178, 1.22), (0.26, 0.045, 0.4), CM("vest_mercier", "#59533e", roughness=0.8), bevel_w=0.015))
    for i in range(4):
        body.append(sphere("button" + str(i), (0.04, -0.205, 1.08 + i * 0.07), 0.018, gold, segs=8, rings=6))
    sash = torus("sash", (0, 0, 1.03), 0.245, 0.048, red, major_seg=26, minor_seg=8)
    sash.scale = (1, 0.74, 1); apply_scale(sash); body.append(sash)
    # heavy official cloak draped over both shoulders
    body.append(sphere("cloakBack", (0, 0.17, 1.2), 0.36, cloak, scale=(1.15, 0.62, 1.35), segs=20, rings=12))
    for sx in (-1, 1):
        body.append(sphere("cloakShoulder" + str(sx), (sx * 0.31, 0.0, 1.4), 0.14, cloak, scale=(1.05, 0.95, 0.75), segs=16, rings=10))
        body.append(cyl_between("cloakSide" + str(sx), (sx * 0.32, 0.08, 1.35), (sx * 0.43, 0.2, 0.32), 0.2, cloak, verts=16, r2=0.28))
    # gold clasp-chain
    for i in range(5):
        a = -0.7 + i * 0.35
        body.append(sphere("claspChain" + str(i), (0.16 * math.sin(a), -0.24, 1.35 - 0.07 * math.cos(a)), 0.025, gold, segs=8, rings=6))
    # iron key badge
    body.append(torus("keyPinRing", (-0.17, -0.235, 1.33), 0.045, 0.013, gold, rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=6))
    body.append(cube("keyPinStem", (-0.17, -0.24, 1.3), (0.025, 0.025, 0.12), gold, bevel_w=0.006))
    body.append(cube("keyPinBit", (-0.15, -0.24, 1.26), (0.055, 0.025, 0.028), gold, bevel_w=0.006))
    body.append(cube("cravat", (0, -0.16, 1.41), (0.14, 0.055, 0.12), CM("cravat_mercier", "#c8bea9", roughness=0.85), bevel_w=0.02))
    make_body(body)
    make_head(skin, hair, style="short", gaunt=True, lip_color=CM("lip_mercier", "#805b52", roughness=0.65), extras=[
        sphere("moustache", (0, -0.133, 1.58), 0.034, hair, scale=(2.2, 0.45, 0.4), segs=12, rings=6),
    ], hat="bicorne", hat_mat=CM("bicorne", "#16181c", roughness=0.65))
    export_character("char_mercier")


def build_violette():
    reset()
    skin = CM("skin_violette", "#cba88d", roughness=0.6)
    hair = CM("hair_violette", "#2b1e1c", roughness=0.68)
    dress = CM("dress_violette", "#252328", roughness=0.86)
    red = CM("shawl_violette", "#78222c", roughness=0.84)
    leather = CM("gloves_violette", "#1a181a", roughness=0.5)
    silver = CM("silver_violette", "#aab1b2", metallic=0.85, roughness=0.34)
    boots = CM("boots_violette", "#1a1818", roughness=0.5)
    make_legs(CM("stocking_violette", "#3d3637", roughness=0.85), boots, boot_top=0.33)
    lantern = []
    # small paper lantern held in left hand
    lantern.append(torus("vLanternHandle", (-0.31, -0.1, 0.67), 0.07, 0.014, leather, rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=5))
    lantern.append(cyl("vLanternBody", (-0.31, -0.16, 0.53), 0.085, 0.2, CM("vLantern", "#a92c35", roughness=0.65, emission="#8c1e2c", strength=1.6), verts=10, bevel_w=0.01))
    lantern.append(cyl("vLanternCap", (-0.31, -0.16, 0.65), 0.09, 0.035, leather, verts=10, bevel_w=0.01))
    make_arms(dress, dress, skin, puff=False, long_cuff=True, glove=leather, props=lantern, prop_side=-1)
    body = []
    body.append(cyl("skirt", (0, 0.02, 0.52), 0.43, 1.02, dress, r2=0.22, verts=28, bevel_w=0.01))
    body.append(sphere("bustle", (0, 0.15, 0.99), 0.22, dress, scale=(1.06, 0.7, 0.8), segs=16, rings=10))
    body.append(torso_piece("bodice", 1.23, 0.175, 0.23, 0.7, dress))
    body.append(torso_piece("bodiceTop", 1.37, 0.23, 0.245, 0.7, red))
    # red draped shawl / sash
    body.append(sphere("redShawlBack", (0, 0.13, 1.31), 0.25, red, scale=(1.12, 0.55, 0.58), segs=18, rings=10))
    for sx in (-1, 1):
        body.append(sphere("redShawlSide" + str(sx), (sx * 0.24, 0.0, 1.31), 0.1, red, scale=(0.65, 1.1, 1.0), segs=12, rings=8))
    body.append(cyl_between("redSashTail", (0.2, -0.15, 1.03), (0.36, -0.28, 0.33), 0.1, red, verts=12, r2=0.15))
    waist = torus("waist", (0, 0, 1.03), 0.225, 0.034, leather, major_seg=24, minor_seg=6)
    waist.scale = (1, 0.73, 1); apply_scale(waist); body.append(waist)
    # dagger at right hip
    body.append(cyl_between("daggerSheath", (0.26, 0.03, 0.98), (0.34, 0.22, 0.52), 0.03, leather, verts=10, r2=0.015))
    body.append(cyl_between("daggerGrip", (0.25, 0.0, 1.0), (0.23, -0.08, 1.1), 0.022, CM("grip_violette", "#402b21", roughness=0.65), verts=8))
    body.append(sphere("daggerPommel", (0.228, -0.09, 1.115), 0.036, silver, segs=10, rings=6))
    body.append(torus("daggerGuard", (0.248, -0.01, 1.02), 0.06, 0.018, silver, rot=(0.55, 0, 0), major_seg=14, minor_seg=5))
    make_body(body)
    make_head(skin, hair, style="bun", gaunt=True, lip_color=CM("lip_violette", "#7e3e46", roughness=0.55), extras=[
        # scar across left cheek
        cube("cheekScar", (-0.072, -0.12, 1.59), (0.012, 0.014, 0.07), CM("scar_violette", "#9b6760", roughness=0.75), rot=(0, 0.35, 0), bevel_w=0),
        sphere("earringV", (0.125, -0.012, 1.575), 0.022, silver, scale=(0.6, 0.5, 1.7), segs=8, rings=6),
        sphere("earringV2", (-0.125, -0.012, 1.575), 0.022, silver, scale=(0.6, 0.5, 1.7), segs=8, rings=6),
    ])
    export_character("char_violette")


# ───────────────────── 守夜人 ─────────────────────

def build_warden():
    reset()
    skin = CM("warden_mask", "#c8c0ae", roughness=0.42)
    robe = CM("warden_robe", "#151318", roughness=0.94)
    robe2 = CM("warden_robe2", "#251d1f", roughness=0.92)
    ash = CM("warden_ash", "#433b38", roughness=0.95)
    iron = CM("warden_iron", "#343639", metallic=0.8, roughness=0.42)
    wax = CM("warden_wax", "#cbbd9f", roughness=0.6)
    redglow = CM("warden_glow", "#b0202d", emission="#a81723", strength=4.0, roughness=0.4)
    crack = CM("warden_crack", "#151318", roughness=0.7)
    # legs mostly hidden by robe; build short dark boot shapes for animation
    make_legs(robe, robe, boot_top=0.3)
    # long skeletal arms; upper robe, fore grey skin, claws
    claw_parts = []
    for side, nm in [(-1, "ArmL"), (1, "ArmR")]:
        sh = (side * 0.34, 0.0, 1.43)
        el = (side * 0.43, -0.02, 1.12)
        wr = (side * 0.40, -0.1, 0.76)
        parts = []
        parts.append(sphere("wSh", sh, 0.16, robe2, scale=(1, 0.75, 0.9), segs=16, rings=10))
        parts.append(cyl_between("wUpper", (side * 0.34, 0, 1.4), el, 0.1, robe2, verts=12, r2=0.075))
        # tattered sleeve strips
        for k in range(3):
            parts.append(cyl_between("wStrip" + str(k), (side * (0.38 + 0.03 * k), 0.02, 1.3 - 0.07 * k), (side * (0.43 + 0.05 * k), 0.04, 0.95 - 0.11 * k), 0.025, ash, verts=6, r2=0.008))
        parts.append(sphere("wElbow", el, 0.075, ash, scale=(0.9, 0.8, 1.0), segs=12, rings=8))
        parts.append(cyl_between("wFore", el, wr, 0.065, ash, verts=12, r2=0.048))
        # wrist wrap
        parts.append(torus("wWristWrap" + str(side), (wr[0], wr[1] + 0.02, wr[2] + 0.06), 0.06, 0.018, wax, major_seg=14, minor_seg=6))
        # long claw fingers
        for k in range(4):
            fa = (k - 1.5) * 0.16
            end = (wr[0] - side * 0.03 + math.sin(fa) * 0.06, wr[1] - 0.15, wr[2] - 0.19 - 0.025 * abs(k - 1.5))
            parts.append(cyl_between("wClaw" + str(k), wr, end, 0.024, ash, verts=8, r2=0.007))
            parts.append(cyl_between("wClawTip" + str(k), end, (end[0] + math.sin(fa) * 0.03, end[1] - 0.04, end[2] - 0.11), 0.012, iron, verts=6, r2=0.002))
        parts.append(sphere("wPalm", (wr[0], wr[1] - 0.03, wr[2] - 0.03), 0.066, ash, scale=(0.9, 1.1, 1.2), segs=12, rings=8))
        # chain manacles
        parts.append(torus("wManacle" + str(side), (wr[0], wr[1], wr[2] + 0.18), 0.1, 0.026, iron, rot=(0.2, 0, 0), major_seg=18, minor_seg=6))
        clean_join(parts, nm, origin=sh)
    body = []
    # ragged floor-length robe as stacked cones; tattered hem strips
    body.append(cyl("wRobeSkirt", (0, 0.03, 0.58), 0.48, 1.18, robe, r2=0.27, verts=28, bevel_w=0.02))
    body.append(cyl("wRobeMid", (0, 0.02, 1.15), 0.34, 0.9, robe2, r2=0.32, verts=24, bevel_w=0.02))
    for k in range(10):
        a = 2 * math.pi * k / 10
        x0, y0 = math.cos(a) * 0.44, math.sin(a) * 0.44 + 0.03
        body.append(cyl_between("wTatter" + str(k), (x0, y0, 0.25), (x0 * 1.18 + 0.05 * math.sin(k * 2.3), y0 * 1.18, 0.01), 0.06, ash if k % 3 == 0 else robe, verts=8, r2=0.012))
    # torso shroud & ragged shoulder mantle
    body.append(torso_piece("wTorso", 1.26, 0.25, 0.34, 0.7, robe2))
    body.append(sphere("wMantle", (0, 0.1, 1.42), 0.39, robe, scale=(1.25, 0.72, 0.45), segs=20, rings=12))
    for k in range(7):
        x = -0.3 + k * 0.1
        body.append(cyl_between("wMantleStrip" + str(k), (x, 0.15 + 0.05 * (k % 2), 1.42), (x * 1.2, 0.24, 1.02 - 0.06 * (k % 3)), 0.035, ash if k % 2 else robe, verts=6, r2=0.01))
    # hanging chains across chest
    for k in range(7):
        x = -0.24 + k * 0.08
        z = 1.23 - 0.11 * math.sin(k * 0.55)
        body.append(torus("wChain" + str(k), (x, -0.235, z), 0.055, 0.018, iron, rot=(0.35, 0.2 * k, 0.4), major_seg=12, minor_seg=5))
    # wax candles melted onto shoulders/chest
    for k, (x, y, z) in enumerate([(-0.26, -0.12, 1.43), (0.18, -0.19, 1.34), (0.34, 0.04, 1.43), (-0.1, -0.25, 1.17)]):
        body.append(cyl("wWaxDrip" + str(k), (x, y, z), 0.045, 0.24, wax, verts=10, r2=0.025, bevel_w=0.01))
        body.append(sphere("wWaxDrop" + str(k), (x + 0.02, y - 0.015, z - 0.16 - k * 0.05), 0.03, wax, scale=(0.7, 0.7, 1.6), segs=8, rings=6))
    # ribcage hint / iron key at belt
    body.append(torus("wIronRing", (0.26, -0.23, 1.02), 0.07, 0.018, iron, rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=5))
    body.append(cyl("wIronKey", (0.26, -0.25, 0.92), 0.025, 0.26, iron, verts=8, bevel_w=0.0))
    body.append(cube("wIronKeyBit", (0.29, -0.25, 0.85), (0.08, 0.03, 0.035), iron, bevel_w=0))
    make_body(body)
    # hooded head with faceless porcelain mask
    headparts = []
    headparts.append(cyl("wNeck", (0, 0.0, 1.48), 0.105, 0.22, ash, verts=12, r2=0.085))
    headparts.append(sphere("wHood", (0, 0.035, 1.68), 0.205, robe, scale=(1.03, 1.0, 1.25), segs=22, rings=14))
    headparts.append(cyl("wHoodCollar", (0, 0.02, 1.48), 0.26, 0.26, robe2, r2=0.18, verts=18, bevel_w=0.02))
    # mask: smooth flattened oval with no eyes, just cracks and a dark mouth-line (porcelain)
    headparts.append(sphere("wMask", (0, -0.132, 1.645), 0.125, skin, scale=(0.84, 0.42, 1.23), segs=24, rings=16))
    headparts.append(sphere("wMaskJaw", (0, -0.115, 1.565), 0.082, skin, scale=(0.86, 0.42, 0.95), segs=18, rings=12))
    # cracks on mask
    for k, (x, z, rz) in enumerate([(-0.045, 1.72, 0.35), (0.02, 1.69, -0.25), (0.055, 1.64, 0.55), (-0.03, 1.60, -0.45)]):
        headparts.append(cube("wCrack" + str(k), (x, -0.184, z), (0.012, 0.014, 0.11), crack, rot=(0, rz, 0.15), bevel_w=0))
    # thin vertical hairline crack through where eyes would be
    headparts.append(cube("wCrackMain", (0.0, -0.187, 1.675), (0.013, 0.014, 0.18), crack, rot=(0, 0.12, 0), bevel_w=0))
    headparts.append(cube("wCrackMain2", (0.012, -0.187, 1.60), (0.013, 0.014, 0.14), crack, rot=(0, -0.3, 0), bevel_w=0))
    # dark hollow eyes? No eyes; add hollow dark ovals just giving shadow
    for sx in (-1, 1):
        headparts.append(sphere("wEyeSocket" + str(sx), (sx * 0.044, -0.181, 1.668), 0.027, crack, scale=(1.0, 0.25, 1.2), segs=12, rings=8))
    # red embers seep from cracks (tiny emissive)
    for k, (x, z) in enumerate([(-0.045, 1.71), (0.01, 1.61), (0.055, 1.66)]):
        headparts.append(sphere("wEmber" + str(k), (x, -0.19, z), 0.012, redglow, segs=8, rings=6))
    # hood rim shadow over forehead
    headparts.append(sphere("wHoodBrim", (0, -0.09, 1.77), 0.16, robe, scale=(1.0, 0.75, 0.36), segs=18, rings=10))
    clean_join(headparts, "Head", origin=(0, 0, 1.44))
    export_character("char_warden")


if __name__ == "__main__":
    build_eleonore()
    build_julien()
    build_seraphine()
    build_isaac()
    build_mathilde()
    build_priest()
    build_doctor()
    build_rose()
    build_pierre()
    build_camille()
    build_mercier()
    build_violette()
    build_warden()
    print("CHARACTERS DONE")
