"""Blender 室内道具（二）：夜莺钟、钟楼机芯、酒架、酒桶、停尸台、棺木、祭坛、长椅、告解室、铁笼、炼金台。"""
import bpy
import math
import random
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from build_world_assets import M
from build_props_furniture import candelabra_tall


def build_bell():
    reset()
    m = M()
    bronze = mat("U_bronze", "#6b5734", metallic=0.85, roughness=0.42)
    bronze_dark = mat("U_bronze_dark", "#3d3222", metallic=0.8, roughness=0.5)
    profile = [(2.4, 1.45, 1.58), (2.0, 1.25, 0.32), (1.68, 1.1, 0.35), (1.33, 0.92, 0.38), (1.0, 0.76, 0.35), (0.66, 0.56, 0.32), (0.34, 0.38, 0.3)]
    for i, (z, r1, depth) in enumerate(profile):
        r2 = profile[i + 1][1] if i + 1 < len(profile) else 0.22
        cyl("BellRing" + str(i), (0, 0, z + depth / 2), r1, depth, bronze if i % 2 == 0 else bronze_dark, r2=r2, verts=36, bevel_w=0.015)
    torus("BellLip", (0, 0, 2.4), 1.45, 0.11, bronze_dark, major_seg=40, minor_seg=8)
    for z, r in [(2.18, 1.35), (1.85, 1.19), (1.3, 0.95), (0.7, 0.6)]:
        torus("BellBand" + str(z), (0, 0, z), r, 0.045, m["gold"], major_seg=36, minor_seg=6)
    for k in range(8):
        a = 2 * math.pi * k / 8
        cube("BellCrossV" + str(k), (math.cos(a) * 1.22, math.sin(a) * 1.22, 1.46), (0.09, 0.09, 0.5), m["gold"], rot=(0, 0, a), bevel_w=0.015)
        cube("BellCrossH" + str(k), (math.cos(a) * 1.25, math.sin(a) * 1.25, 1.5), (0.32, 0.08, 0.08), m["gold"], rot=(0, 0, a), bevel_w=0.015)
    cyl("BellInterior", (0, 0, 2.24), 1.25, 0.06, m["charred"], verts=32, bevel_w=0)
    cyl("ClapperRod", (0, 0, 1.35), 0.075, 1.8, m["iron"], verts=10, bevel_w=0.01)
    sphere("ClapperBall", (0, 0, 0.62), 0.31, m["iron"], scale=(1, 1, 1.15), segs=18, rings=12)
    torus("BellCrownLoop", (0, 0, 2.92), 0.45, 0.14, bronze, rot=(math.radians(90), 0, 0), major_seg=24, minor_seg=8)
    cube("BellYoke", (0, 0, 3.34), (5.1, 0.42, 0.42), m["wood_dark"], bevel_w=0.07)
    for sx in (-1.3, 1.3):
        cube("YokeStrap" + str(sx), (sx, 0, 3.1), (0.18, 0.52, 0.74), m["iron"], bevel_w=0.03)
        sphere("YokeStrapBolt" + str(sx), (sx, -0.29, 3.15), 0.09, m["gold"], segs=10, rings=6)
    for sx in (-2.3, 2.3):
        cyl("YokePin" + str(sx), (sx, -0.3, 3.34), 0.17, 0.18, m["gold"], rot=(math.radians(90), 0, 0), verts=18, bevel_w=0.02)
    export_asset("bell")


def gear(name_, loc, radius, teeth, thick=0.16, mat_g="brass", rot=(math.radians(90), 0, 0)):
    m = M()
    x, y, z = loc
    cyl(name_ + "_disc", loc, radius, thick, m[mat_g], rot=rot, verts=max(16, teeth), bevel_w=0.02)
    torus(name_ + "_rim", loc, radius * 0.88, 0.06, m[mat_g], rot=rot, major_seg=24, minor_seg=6)
    torus(name_ + "_inner", loc, radius * 0.45, 0.055, m["iron"], rot=rot, major_seg=20, minor_seg=6)
    for k in range(teeth):
        a = 2 * math.pi * k / teeth
        tx = x + math.cos(a) * (radius + 0.07)
        tz = z + math.sin(a) * (radius + 0.07)
        cube(name_ + "_tooth" + str(k), (tx, y, tz), (0.13, thick, 0.18), m[mat_g], rot=(0, -a + math.pi / 2, 0), bevel_w=0.02)
    for k in range(4):
        a = math.pi * k / 2 + 0.3
        cyl_between(name_ + "_spoke" + str(k), (x, y, z), (x + math.cos(a) * radius * 0.84, y, z + math.sin(a) * radius * 0.84), 0.055, m[mat_g], verts=8)
    cyl(name_ + "_hub", loc, radius * 0.19, thick + 0.1, m["iron"], rot=rot, verts=16, bevel_w=0.02)


def build_clockwork():
    reset()
    m = M()
    m["bronze"] = mat("U_bronze", "#6b5734", metallic=0.85, roughness=0.42)
    gear("GearBig", (0, 0.2, 2.0), 1.15, 20, 0.16, "brass")
    gear("GearTop", (1.0, 0.29, 3.03), 0.62, 13, 0.14, "gold")
    gear("GearSmall", (-0.95, 0.25, 1.1), 0.55, 11, 0.14, "brass")
    gear("GearLow", (0.5, 0.32, 0.7), 0.72, 15, 0.13, "bronze")
    gear("GearSide", (-1.55, 0.18, 2.45), 0.48, 9, 0.12, "iron")
    for sx in (-1.9, 1.9):
        cube("CWPost" + str(sx), (sx, 0.3, 1.72), (0.24, 0.3, 3.5), m["wood_dark"], bevel_w=0.05)
    for z in (0.0, 3.42):
        cube("CWBeam" + str(z), (0, 0.3, z), (4.2, 0.34, 0.26), m["wood_dark"], bevel_w=0.05)
    cyl("CWCrankShaft", (2.15, 0.1, 1.15), 0.09, 0.5, m["iron"], rot=(0, math.radians(90), 0), verts=12)
    cyl_between("CWCrankArm", (2.42, 0.1, 1.15), (2.42, 0.1, 1.65), 0.05, m["iron"], verts=8)
    sphere("CWCrankKnob", (2.42, 0.1, 1.72), 0.13, m["wood_dark"], segs=12, rings=8)
    for k in range(9):
        torus("CWChain" + str(k), (1.76, 0.3, 2.0 + k * 0.17), 0.095, 0.028, m["iron"], rot=(0, math.radians(90), 0), major_seg=12, minor_seg=6)
    cube("CWBase", (0, 0.3, -0.12), (4.6, 1.1, 0.28), m["stone_dark"], bevel_w=0.06)
    export_asset("clockwork")


def build_wine_rack():
    reset()
    m = M()
    w, h, d = 3.8, 2.5, 0.62
    bottle_mat = mat("U_bottle_green", "#1a2c22", roughness=0.2, metallic=0.15)
    bottle_amber = mat("U_bottle_amber", "#4b2c17", roughness=0.2, metallic=0.1)
    for sx in (-w / 2, 0, w / 2):
        cube("WRPost" + str(sx), (sx, 0, h / 2), (0.18, d, h), m["wood_dark"], bevel_w=0.04)
    for z in (0.12, 0.68, 1.24, 1.8, 2.36):
        cube("WRSh" + str(z), (0, 0, z), (w, d, 0.12), m["wood_dark"], bevel_w=0.03)
    for ix in range(2):
        cx = -w / 4 + ix * w / 2
        for k in range(4):
            zc = 0.4 + 0.56 * k
            cube("WRDiag", (cx - 0.42, -d / 2 + 0.09, zc), (0.09, 0.1, 0.78), m["wood_old"], rot=(0, math.radians(48), 0), bevel_w=0.02)
            cube("WRDiag2", (cx + 0.42, -d / 2 + 0.09, zc), (0.09, 0.1, 0.78), m["wood_old"], rot=(0, math.radians(-48), 0), bevel_w=0.02)
    rng = random.Random(88)
    for row in range(4):
        for col in range(8):
            if rng.random() < 0.28:
                continue
            bx = -w / 2 + 0.35 + col * 0.43
            bz = 0.42 + row * 0.56
            bmat = bottle_mat if rng.random() < 0.7 else bottle_amber
            cyl("WRBottle", (bx, -d / 2 + 0.35, bz), 0.075, 0.38, bmat, rot=(math.radians(90), 0, 0), verts=10, bevel_w=0.02)
            cyl("WRBottleNeck", (bx, -d / 2 + 0.62, bz), 0.032, 0.18, bmat, rot=(math.radians(90), 0, 0), verts=8, bevel_w=0)
    cube("WRCornice", (0, 0, h + 0.1), (w + 0.25, d + 0.15, 0.18), m["wood_dark"], bevel_w=0.04)
    export_asset("wine_rack")


def build_barrel():
    reset()
    m = M()
    cyl("BarrelBody", (0, 0, 0.62), 0.52, 1.15, m["wood_old"], verts=24, r2=0.42, bevel_w=0.04)
    cyl("BarrelBulge", (0, 0, 0.6), 0.56, 0.6, m["wood_old"], verts=24, bevel_w=0.04)
    for z in (0.12, 0.38, 0.84, 1.1):
        torus("BarrelHoop" + str(z), (0, 0, z), 0.53 if z in (0.38, 0.84) else 0.43, 0.028, m["iron"], major_seg=24, minor_seg=6)
    cyl("BarrelTop", (0, 0, 1.21), 0.41, 0.04, m["wood_dark"], verts=24, bevel_w=0.015)
    cyl("BarrelBunghole", (0.2, 0, 1.24), 0.07, 0.08, m["wood_dark"], verts=10, bevel_w=0.01)
    export_asset("barrel")


def build_slab():
    reset()
    m = M()
    cube("SlabBase", (0, 0, 0.12), (2.7, 1.15, 0.24), m["stone_dark"], bevel_w=0.07)
    for sx in (-1.0, 1.0):
        cube("SlabLeg" + str(sx), (sx, 0, 0.45), (0.42, 0.82, 0.42), m["stone"], bevel_w=0.06)
    cube("SlabTop", (0, 0, 0.79), (2.55, 1.08, 0.25), m["stone_light"], bevel_w=0.09)
    cube("SlabRim", (0, 0, 0.93), (2.65, 1.18, 0.07), m["stone"], bevel_w=0.04)
    sphere("SheetHead", (-0.86, 0, 1.07), 0.2, m["plaster"], scale=(1.15, 0.95, 0.75), segs=18, rings=12)
    sphere("SheetTorso", (-0.3, 0, 1.13), 0.32, m["plaster"], scale=(1.55, 1.05, 0.62), segs=18, rings=12)
    sphere("SheetHips", (0.1, 0, 1.08), 0.28, m["plaster"], scale=(1.2, 1.0, 0.6), segs=16, rings=10)
    cyl_between("SheetLegs", (0.18, 0, 1.04), (1.05, 0, 1.06), 0.24, m["plaster"], verts=14, r2=0.19)
    sphere("SheetFeet", (1.08, 0, 1.12), 0.19, m["plaster"], scale=(0.8, 0.9, 0.7), segs=12, rings=8)
    for k, x in enumerate((-0.55, -0.1, 0.35, 0.75)):
        cyl_between("SheetFold" + str(k), (x, -0.33, 1.04), (x + 0.08, 0.34, 1.09), 0.035, m["plaster"], verts=6)
    cyl_between("SheetArm", (-0.3, 0.33, 1.12), (-0.06, 0.57, 0.99), 0.075, m["plaster"], verts=10, r2=0.055)
    sphere("SlabHand", (-0.03, 0.62, 0.99), 0.065, m["wax"], scale=(1.0, 1.1, 0.6), segs=10, rings=6)
    cube("ToeTag", (1.14, 0.19, 0.95), (0.17, 0.1, 0.02), m["paper"], rot=(0, 0.1, 0.4), bevel_w=0)
    cyl_between("ToeString", (1.08, 0.1, 1.03), (1.14, 0.19, 0.98), 0.012, m["rope"], verts=5)
    cyl_between("FlowerStem", (1.25, -0.43, 0.94), (1.43, -0.52, 1.1), 0.015, m["leaf"], verts=5)
    sphere("FlowerHead", (1.45, -0.53, 1.11), 0.085, m["stained_red"], scale=(1, 1, 0.7), segs=8, rings=6)
    export_asset("morgue_slab")


def build_coffin():
    reset()
    m = M()
    cube("CoffinBody", (0, 0, 0.28), (0.78, 2.05, 0.46), m["wood_dark"], bevel_w=0.08)
    cube("CoffinLid", (0, 0, 0.58), (0.9, 2.15, 0.16), m["wood_old"], bevel_w=0.1)
    for sx in (-0.36, 0.36):
        cube("CoffinEdge" + str(sx), (sx * 1.18, 0, 0.42), (0.08, 1.85, 0.07), m["gold"], bevel_w=0.02)
        for sy in (-0.62, 0.0, 0.62):
            torus("CoffinHandle" + str(sx) + str(sy), (sx * 1.33, sy, 0.32), 0.1, 0.022, m["brass"], rot=(math.radians(90), 0, 0), major_seg=14, minor_seg=5)
    cube("CoffinCrossV", (0, -0.48, 0.67), (0.08, 0.55, 0.035), m["gold"], bevel_w=0.01)
    cube("CoffinCrossH", (0, -0.56, 0.67), (0.34, 0.08, 0.035), m["gold"], bevel_w=0.01)
    cube("CoffinCloth", (0.2, 0.65, 0.68), (0.42, 0.5, 0.025), m["plaster"], rot=(0, 0, 0.2), bevel_w=0.01)
    for k in range(3):
        sphere("CoffinFlower" + str(k), (0.32 + k * 0.08, 0.5 + k * 0.08, 0.72), 0.06, m["plaster"], segs=8, rings=6)
    export_asset("coffin")


def build_altar():
    reset()
    m = M()
    cube("AltarStep1", (0, 0, 0.12), (4.4, 2.4, 0.24), m["stone_light"], bevel_w=0.06)
    cube("AltarStep2", (0, 0, 0.33), (3.7, 1.9, 0.24), m["stone_light"], bevel_w=0.06)
    cube("AltarBody", (0, 0, 0.96), (3.0, 1.18, 1.05), m["stone"], bevel_w=0.08)
    cube("AltarCloth", (0, -0.05, 1.5), (3.16, 1.34, 0.06), m["plaster"], bevel_w=0.02)
    cube("AltarFrontCloth", (0, -0.64, 1.12), (1.3, 0.05, 0.76), m["velvet_red"], bevel_w=0.02)
    cube("AltarClothTrim", (0, -0.68, 1.43), (1.4, 0.04, 0.08), m["gold"], bevel_w=0.01)
    cube("AltarClothTrimB", (0, -0.68, 0.83), (1.4, 0.04, 0.08), m["gold"], bevel_w=0.01)
    cube("AltarCrossV", (0, -0.69, 1.12), (0.11, 0.045, 0.62), m["gold"], bevel_w=0.015)
    cube("AltarCrossH", (0, -0.69, 1.24), (0.4, 0.045, 0.09), m["gold"], bevel_w=0.015)
    cube("AltarTopCrossV", (0, 0.15, 2.1), (0.12, 0.14, 1.08), m["gold"], bevel_w=0.03)
    cube("AltarTopCrossH", (0, 0.15, 2.3), (0.66, 0.14, 0.12), m["gold"], bevel_w=0.03)
    sphere("AltarCrossGem", (0, 0.07, 2.3), 0.08, m["stained_red"], scale=(1, 0.4, 1), segs=10, rings=6)
    for sx in (-1.2, 1.2):
        candelabra_tall("AltarCandle" + str(sx), (sx, 0.1, 1.54), h=0.85, arms=3, scale=0.95)
    for k in range(7):
        sphere("AltarTassel" + str(k), (-0.6 + k * 0.2, -0.69, 0.74), 0.045, m["gold"], scale=(0.7, 0.7, 1.6), segs=8, rings=6)
    export_asset("altar")


def build_pew():
    reset()
    m = M()
    cube("PewSeat", (0, 0, 0.5), (2.8, 0.52, 0.1), m["wood_dark"], bevel_w=0.04)
    cube("PewBack", (0, 0.24, 0.88), (2.85, 0.1, 0.95), m["wood_dark"], bevel_w=0.035, rot=(math.radians(-5), 0, 0))
    cube("PewBackTop", (0, 0.3, 1.35), (2.95, 0.13, 0.15), m["wood_dark"], bevel_w=0.04)
    for sx in (-1.28, 1.28):
        cube("PewEnd" + str(sx), (sx, 0.05, 0.68), (0.14, 0.7, 1.36), m["wood_dark"], bevel_w=0.05)
        sphere("PewFinial" + str(sx), (sx, 0.22, 1.42), 0.11, m["brass"], segs=10, rings=8)
    for k in range(3):
        cube("PewBackPanel" + str(k), (-0.86 + k * 0.86, 0.17, 0.88), (0.65, 0.035, 0.62), m["wood_old"], bevel_w=0.025)
    cube("PewKneeler", (0, 0.58, 0.2), (2.5, 0.23, 0.09), m["velvet_red"], bevel_w=0.04)
    export_asset("pew")


def build_confessional():
    reset()
    m = M()
    cube("ConfBase", (0, 0, 0.12), (2.7, 1.6, 0.24), m["wood_dark"], bevel_w=0.05)
    cube("ConfBody", (0, 0, 1.44), (2.5, 1.4, 2.5), m["wood_dark"], bevel_w=0.08)
    cube("ConfTop", (0, 0, 2.76), (2.8, 1.65, 0.2), m["wood_dark"], bevel_w=0.06)
    gable("ConfRoof", (0, 0, 2.86), 2.7, 1.45, 0.75, m["wood_old"], ridge="x", overhang=0.2)
    cube("ConfOpening", (0, -0.71, 1.38), (0.86, 0.06, 1.85), m["charred"], bevel_w=0.05)
    cube("ConfCurtain", (0, -0.76, 1.42), (0.7, 0.04, 1.8), m["velvet_red"], bevel_w=0.02)
    for k in range(5):
        cube("ConfCurtainFold" + str(k), (-0.26 + k * 0.13, -0.79, 1.42), (0.045, 0.035, 1.75), m["velvet_blue"], bevel_w=0.01)
    for sx in (-0.88, 0.88):
        cube("ConfGrilleBack" + str(sx), (sx, -0.72, 1.62), (0.56, 0.05, 0.8), m["charred"], bevel_w=0.02)
        for k in range(5):
            cube("ConfGrilleBar" + str(sx) + str(k), (sx - 0.23 + k * 0.115, -0.77, 1.62), (0.035, 0.04, 0.8), m["wood_old"], bevel_w=0.01)
        cube("ConfGrilleSill" + str(sx), (sx, -0.83, 1.18), (0.7, 0.26, 0.09), m["wood_old"], bevel_w=0.025)
        cube("ConfSidePanel" + str(sx), (sx, -0.71, 0.55), (0.66, 0.06, 0.65), m["wood_old"], bevel_w=0.03)
    cube("ConfCrossV", (0, -0.73, 2.48), (0.08, 0.06, 0.46), m["gold"], bevel_w=0.015)
    cube("ConfCrossH", (0, -0.73, 2.55), (0.28, 0.06, 0.075), m["gold"], bevel_w=0.015)
    cube("ConfKneel", (0, -1.0, 0.16), (0.95, 0.34, 0.12), m["velvet_red"], bevel_w=0.04)
    export_asset("confessional")


def build_cage():
    reset()
    m = M()
    w, d, h = 2.5, 2.2, 2.4
    cube("CageFloor", (0, 0, 0.08), (w + 0.2, d + 0.2, 0.16), m["stone_dark"], bevel_w=0.04)
    for sx in (-w / 2, w / 2):
        for sy in (-d / 2, 0, d / 2):
            cube("CagePost", (sx, sy, h / 2), (0.11, 0.11, h), m["iron"], bevel_w=0.025)
    for sy in (-d / 2, 0, d / 2):
        cube("CageTopBeam", (0, sy, h), (w, 0.13, 0.13), m["iron"], bevel_w=0.025)
    for sx in (-w / 2, w / 2):
        cube("CageTopSide", (sx, 0, h), (0.13, d, 0.13), m["iron"], bevel_w=0.025)
    for side in (-1, 1):
        for k in range(6):
            x = -w / 2 + 0.2 + k * (w - 0.4) / 5
            cyl_between("CageBarF" + str(side) + str(k), (x, side * d / 2, 0.18), (x, side * d / 2, h), 0.024, m["iron"], verts=6)
        for k in range(5):
            y = -d / 2 + 0.22 + k * (d - 0.44) / 4
            cyl_between("CageBarS" + str(side) + str(k), (side * w / 2, y, 0.18), (side * w / 2, y, h), 0.024, m["iron"], verts=6)
    for k in range(3):
        x = -w / 2 + 0.25 + k * 0.2
        cyl_between("CageBarFront" + str(k), (x, -d / 2, 0.18), (x, -d / 2, h), 0.028, m["iron"], verts=6)
    for k in range(4):
        x = 0.12 + k * 0.22
        cyl_between("CageDoorBar" + str(k), (x, -d / 2 - 0.02, 0.18), (x, -d / 2 - 0.02, h - 0.08), 0.028, m["iron"], verts=6)
    for z in (0.45, 1.25, 2.16):
        cube("CageDoorRail" + str(z), (0.5, -d / 2 - 0.02, z), (1.05, 0.07, 0.07), m["iron"], bevel_w=0.02)
    cube("CageLock", (0.95, -d / 2 - 0.09, 1.05), (0.24, 0.16, 0.3), m["brass"], bevel_w=0.04)
    torus("CageLockRing", (0.95, -d / 2 - 0.2, 1.0), 0.09, 0.025, m["gold"], rot=(math.radians(90), 0, 0), major_seg=14, minor_seg=5)
    for k in range(4):
        torus("CageChain" + str(k), (-0.65 + k * 0.12, 0.4, 0.45 + (k % 2) * 0.09), 0.065, 0.022, m["iron"], rot=(math.radians(90), 0, k * 0.6), major_seg=12, minor_seg=5)
    export_asset("cage")


def build_alchemy_set():
    reset()
    m = M()
    bottle_green = mat("U_bottle_green", "#1a2c22", roughness=0.2)
    bottle_amber = mat("U_bottle_amber", "#4b2c17", roughness=0.2)
    cube("AlTableTop", (0, 0, 0.86), (2.7, 1.15, 0.12), m["wood_dark"], bevel_w=0.05)
    cube("AlTableInset", (0, -0.05, 0.925), (2.2, 0.76, 0.025), m["stone_dark"], bevel_w=0.02)
    for sx in (-1.15, 1.15):
        for sy in (-0.42, 0.42):
            cube("AlLeg" + str(sx) + str(sy), (sx, sy, 0.41), (0.16, 0.16, 0.78), m["wood_dark"], bevel_w=0.04)
    cube("AlApron", (0, 0, 0.68), (2.38, 0.92, 0.18), m["wood_dark"], bevel_w=0.04)
    for sx in (-0.6, 0, 0.6):
        cube("AlDrawer" + str(sx), (sx, -0.48, 0.66), (0.5, 0.05, 0.16), m["wood_old"], bevel_w=0.03)
        sphere("AlKnob" + str(sx), (sx, -0.52, 0.66), 0.045, m["brass"], segs=8, rings=6)
    for sx in (-1.2, 1.2):
        cube("AlBackPost" + str(sx), (sx, 0.48, 1.5), (0.13, 0.13, 1.35), m["wood_dark"], bevel_w=0.025)
    for z in (1.25, 1.72, 2.14):
        cube("AlBackShelf" + str(z), (0, 0.48, z), (2.45, 0.3, 0.08), m["wood_old"], bevel_w=0.025)
    rng = random.Random(22)
    for row, z in enumerate((1.32, 1.79, 2.2)):
        for k in range(8):
            if rng.random() < 0.22:
                continue
            bx = -1.0 + k * 0.285
            rv = rng.random()
            bm = bottle_green if rv < 0.5 else (bottle_amber if rv < 0.8 else m["glass_clear"])
            cyl("AlBottle" + str(row) + str(k), (bx, 0.38, z + 0.19), 0.075, 0.3, bm, verts=10, bevel_w=0.02)
            cyl("AlBottleNeck" + str(row) + str(k), (bx, 0.38, z + 0.39), 0.032, 0.14, bm, verts=8, bevel_w=0.01)
    sphere("AlRetort", (-0.35, 0, 1.27), 0.3, m["glass"], scale=(1, 1, 1.08), segs=18, rings=12)
    cyl("AlRetortNeck", (-0.35, 0, 1.63), 0.09, 0.38, m["glass"], verts=12, r2=0.05, bevel_w=0.01)
    pts = [(-0.35, 0, 1.8), (-0.28, 0, 2.04), (-0.05, 0, 2.18), (0.3, 0, 2.16), (0.63, 0, 1.98), (0.83, 0, 1.66), (0.86, 0, 1.32)]
    for i in range(len(pts) - 1):
        cyl_between("AlSwan" + str(i), pts[i], pts[i + 1], 0.062 if i < 5 else 0.045, m["glass"], verts=10)
    sphere("AlFlask", (0.86, 0, 1.14), 0.2, m["glass"], scale=(1, 1, 1.1), segs=16, rings=10)
    cyl("AlFlaskNeck", (0.86, 0, 1.34), 0.055, 0.18, m["glass"], verts=10, bevel_w=0.01)
    sphere("AlLiquid", (-0.35, 0, 1.19), 0.22, m["stained_red"], scale=(1, 1, 0.65), segs=16, rings=10)
    for k in range(3):
        a = 2 * math.pi * k / 3
        cyl_between("AlTripod" + str(k), (-0.35 + math.cos(a) * 0.27, math.sin(a) * 0.27, 0.94), (-0.35 + math.cos(a) * 0.21, math.sin(a) * 0.21, 1.38), 0.028, m["iron"], verts=7)
    torus("AlTripodRing", (-0.35, 0, 1.31), 0.21, 0.028, m["iron"], major_seg=18, minor_seg=6)
    cyl("AlBurner", (-0.35, 0, 1.03), 0.14, 0.24, m["brass"], verts=12, bevel_w=0.03)
    sphere("AlFlame", (-0.35, 0, 1.19), 0.07, m["warm"], scale=(0.8, 0.8, 1.5), segs=8, rings=6)
    cube("AlRackBase", (0.3, -0.28, 0.97), (0.95, 0.25, 0.07), m["wood_old"], bevel_w=0.02)
    cube("AlRackTop", (0.3, -0.28, 1.24), (0.95, 0.23, 0.05), m["wood_old"], bevel_w=0.02)
    for k in range(6):
        tx = -0.08 + k * 0.145
        liquid = [m["stained_red"], m["stained_green"], m["stained_gold"], m["glass_clear"], m["stained_blue"], m["stained_gold"]][k]
        cyl("AlTube" + str(k), (tx, -0.28, 1.23), 0.038, 0.42, m["glass_clear"], verts=10, bevel_w=0.015)
        cyl("AlTubeLiq" + str(k), (tx, -0.28, 1.13), 0.03, 0.2, liquid, verts=10, bevel_w=0.01)
    sphere("AlMortar", (0.92, -0.26, 1.03), 0.17, m["stone_light"], scale=(1, 1, 0.85), segs=14, rings=10)
    cyl_between("AlPestle", (0.87, -0.28, 1.1), (1.08, -0.2, 1.38), 0.035, m["stone_light"], verts=8)
    cube("AlBook", (-0.95, -0.25, 0.97), (0.46, 0.34, 0.06), m["paper"], rot=(0, 0, -0.15), bevel_w=0.015)
    cube("AlBookCover", (-0.95, -0.25, 0.94), (0.51, 0.38, 0.035), m["velvet_blue"], rot=(0, 0, -0.15), bevel_w=0.02)
    export_asset("alchemy_set")


if __name__ == "__main__":
    build_bell()
    build_clockwork()
    build_wine_rack()
    build_barrel()
    build_slab()
    build_coffin()
    build_altar()
    build_pew()
    build_confessional()
    build_cage()
    build_alchemy_set()
    print("RITUAL PROPS DONE")
