"""Blender 室内家具道具（一）：钟、餐桌、椅子、沙发、壁炉、书架、书桌、烛台、吊灯、床、钢琴、边桌、梳妆镜。"""
import bpy
import math
import random
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from build_world_assets import M


def book_row(prefix, x0, x1, y, zbase, height=0.44, depth=0.25, seed=1, gap_prob=0.1):
    m = M()
    rng = random.Random(seed)
    palette = ["#4e1f24", "#26394a", "#3e3b27", "#4d3a25", "#2c2a36", "#563b2c", "#1e3b36", "#5c4630", "#3a2333", "#5a4c33"]
    x = x0
    i = 0
    while x < x1 - 0.09:
        if rng.random() < gap_prob:
            x += rng.uniform(0.08, 0.2)
            continue
        w = rng.uniform(0.075, 0.14)
        h = height * rng.uniform(0.72, 1.12)
        col = palette[rng.randrange(len(palette))]
        mat_b = mat("U_book_" + col.strip("#"), col, roughness=0.8)
        if x + w > x1:
            break
        cube(f"{prefix}_book{i}", (x + w / 2, y, zbase + h / 2), (w, depth, h), mat_b, rot=(0, 0, 0), bevel_w=0.012)
        cube(f"{prefix}_band{i}", (x + w / 2, y - depth / 2 - 0.006, zbase + h * 0.78), (w * 0.9, 0.012, 0.035), mat("U_brass", "#a17d3f", metallic=0.9, roughness=0.32), bevel_w=0)
        x += w + rng.uniform(0.005, 0.02)
        i += 1


def candelabra_tall(name_, loc, h=1.6, arms=3, scale=1.0):
    m = M()
    x, y, z = loc
    cyl(name_ + "_base", (x, y, z + 0.07 * scale), 0.19 * scale, 0.12 * scale, m["brass"], verts=16, bevel_w=0.02)
    sphere(name_ + "_baseball", (x, y, z + 0.17 * scale), 0.13 * scale, m["brass"], scale=(1, 1, 0.8), segs=12, rings=8)
    cyl(name_ + "_stem", (x, y, z + h * 0.45), 0.045 * scale, h * 0.72, m["brass"], verts=12, bevel_w=0.01)
    for k in range(3):
        sphere(name_ + "_knop" + str(k), (x, y, z + h * (0.25 + 0.15 * k)), 0.075 * scale, m["brass"], segs=10, rings=6)
    if arms <= 1:
        cyl(name_ + "_cup", (x, y, z + h * 0.83), 0.11 * scale, 0.05 * scale, m["brass"], r2=0.16 * scale, verts=14, bevel_w=0.015)
        candle(name_ + "_candle", x, y, z + h * 0.86, height=0.28 * scale, radius=0.04 * scale)
    else:
        for k in (-1, 1):
            ex = x + k * 0.38 * scale
            ez = z + h * 0.8
            cyl_between(name_ + "_arm" + str(k), (x, y, z + h * 0.62), (x + k * 0.2 * scale, y, z + h * 0.73), 0.035 * scale, m["brass"], verts=8)
            cyl_between(name_ + "_arm2" + str(k), (x + k * 0.2 * scale, y, z + h * 0.73), (ex, y, ez), 0.035 * scale, m["brass"], verts=8)
            cyl(name_ + "_cup" + str(k), (ex, y, ez + 0.03 * scale), 0.1 * scale, 0.05 * scale, m["brass"], r2=0.15 * scale, verts=14, bevel_w=0.012)
            candle(name_ + f"_candle{k}", ex, y, ez + 0.05 * scale, height=0.28 * scale, radius=0.038 * scale)
        cyl(name_ + "_cupC", (x, y, z + h * 0.86), 0.1 * scale, 0.05 * scale, m["brass"], r2=0.16 * scale, verts=14, bevel_w=0.015)
        candle(name_ + "_candleC", x, y, z + h * 0.88, height=0.36 * scale, radius=0.04 * scale)


def chair_at(prefix, pos, facing=1.0, mat_velvet="velvet_red"):
    m = M()
    s = 1.0 if facing >= 0 else -1.0
    x, y = pos
    cube(prefix + "_seat", (x, y, 0.48), (0.48, 0.48, 0.09), m[mat_velvet], bevel_w=0.04)
    cube(prefix + "_frame", (x, y, 0.42), (0.52, 0.52, 0.07), m["wood_dark"], bevel_w=0.03)
    for dx in (-0.2, 0.2):
        for dy in (-0.2, 0.2):
            cube(prefix + "_leg", (x + dx, y + dy, 0.21), (0.065, 0.065, 0.42), m["wood_dark"], bevel_w=0.02)
            cube(prefix + "_legfoot", (x + dx, y + dy, 0.025), (0.085, 0.085, 0.05), m["brass"], bevel_w=0.015)
    by = y - s * 0.23
    for dx in (-0.22, 0.22):
        cube(prefix + "_backpost", (x + dx, by, 0.83), (0.075, 0.075, 0.95), m["wood_dark"], bevel_w=0.025)
    cube(prefix + "_backtop", (x, by, 1.27), (0.54, 0.09, 0.15), m["wood_dark"], bevel_w=0.035)
    cube(prefix + "_backpad", (x, by + s * 0.01, 0.97), (0.38, 0.06, 0.5), m[mat_velvet], bevel_w=0.03)
    for k in range(3):
        cube(prefix + "_backspindle" + str(k), (x - 0.13 + k * 0.13, by, 0.7), (0.035, 0.045, 0.36), m["wood_dark"], bevel_w=0.01)


def build_grandfather_clock():
    reset()
    m = M()
    cube("GCFoot", (0, 0, 0.13), (1.4, 0.78, 0.26), m["wood_dark"], bevel_w=0.06)
    cube("GCBase", (0, 0, 0.72), (1.26, 0.66, 1.0), m["wood_dark"], bevel_w=0.08)
    cube("GCBaseInset", (0, -0.345, 0.72), (0.84, 0.05, 0.64), m["wood_old"], bevel_w=0.04)
    cube("GCBasePanel", (0, -0.38, 0.72), (0.56, 0.04, 0.42), m["wood_dark"], bevel_w=0.03)
    sphere("GCBaseOrnament", (0, -0.41, 0.72), 0.12, m["brass"], segs=12, rings=8)
    cube("GCWaist", (0, 0, 1.82), (0.96, 0.52, 1.45), m["wood_dark"], bevel_w=0.06)
    cube("GCWaistWindow", (0, -0.28, 1.75), (0.55, 0.05, 0.92), m["charred"], bevel_w=0.03)
    torus("GCWaistFrame", (0, -0.31, 1.75), 0.35, 0.04, m["brass"], rot=(math.radians(90), 0, 0), major_seg=20, minor_seg=6)
    cube("GCWaistGlass", (0, -0.315, 1.75), (0.52, 0.02, 0.8), m["glass"], bevel_w=0)
    cyl_between("GCPendulumRod", (0, -0.33, 2.18), (0.12, -0.34, 1.43), 0.022, m["brass"], verts=8)
    sphere("GCPendulumBob", (0.12, -0.35, 1.4), 0.16, m["gold"], scale=(1, 0.35, 1), segs=16, rings=10)
    for i in range(4):
        cyl_between("GCCable", (-0.15 + i * 0.1, -0.32, 2.16), (-0.15 + i * 0.1, -0.32, 1.48 + i * 0.08), 0.017, m["brass"], verts=6)
    cube("GCHood", (0, 0, 2.86), (1.22, 0.68, 0.98), m["wood_dark"], bevel_w=0.08)
    cube("GCHoodCornice", (0, 0, 3.37), (1.42, 0.82, 0.16), m["wood_dark"], bevel_w=0.06)
    cube("GCCresting", (0, 0, 3.52), (0.9, 0.55, 0.18), m["wood_dark"], bevel_w=0.06)
    sphere("GCFinial", (0, 0, 3.72), 0.15, m["brass"], segs=12, rings=8)
    cyl("GCFinialTip", (0, 0, 3.95), 0.06, 0.3, m["brass"], r2=0.01, verts=8)
    cyl("GCFaceRim", (0, -0.36, 2.86), 0.50, 0.1, m["gold"], rot=(math.radians(90), 0, 0), verts=36, bevel_w=0.03)
    cyl("GCFace", (0, -0.42, 2.86), 0.42, 0.06, m["warm_dim"], rot=(math.radians(90), 0, 0), verts=36, bevel_w=0)
    for k in range(12):
        a = k * math.pi / 6
        cube("GCTick" + str(k), (math.sin(a) * 0.34, -0.47, 2.86 + math.cos(a) * 0.34), (0.035 if k % 3 else 0.07, 0.03, 0.13), m["iron"], rot=(0, a, 0), bevel_w=0)
    cube("GCHourHand", (0.053, -0.49, 2.9), (0.055, 0.035, 0.26), m["iron"], rot=(0, math.radians(-24), 0), bevel_w=0.006)
    cube("GCMinuteHand", (-0.17, -0.5, 2.75), (0.04, 0.035, 0.37), m["iron"], rot=(0, math.radians(78), 0), bevel_w=0.006)
    sphere("GCHub", (0, -0.52, 2.86), 0.055, m["gold"], segs=10, rings=8)
    for sx in (-0.52, 0.52):
        cube("GCColumn" + str(sx), (sx, -0.31, 2.86), (0.13, 0.19, 0.95), m["wood_old"], bevel_w=0.035)
        sphere("GCColCap" + str(sx), (sx, -0.34, 3.31), 0.095, m["brass"], segs=10, rings=8)
    export_asset("grandfather_clock")


def build_dining_table():
    reset()
    m = M()
    cube("TableTop", (0, 0, 0.79), (5.6, 1.68, 0.13), m["wood_dark"], bevel_w=0.06)
    cube("TableTopInset", (0, 0, 0.862), (4.8, 1.16, 0.02), m["wood_old"], bevel_w=0.02)
    cube("TableApron", (0, 0, 0.66), (4.95, 1.34, 0.18), m["wood_dark"], bevel_w=0.04)
    for sx in (-2.45, 2.45):
        for sy in (-0.58, 0.58):
            cyl("TableLeg" + str(sx) + str(sy), (sx, sy, 0.38), 0.1, 0.62, m["wood_dark"], r2=0.055, verts=12, bevel_w=0.02)
            sphere("TableFoot" + str(sx) + str(sy), (sx, sy, 0.08), 0.09, m["brass"], scale=(1, 1, 0.6), segs=10, rings=8)
    cube("TableRunner", (0, 0, 0.88), (4.7, 0.5, 0.025), m["velvet_red"], bevel_w=0.01)
    for sx in (-2.32, 2.32):
        cube("RunnerEnd" + str(sx), (sx, 0, 0.865), (0.22, 0.5, 0.03), m["gold"], bevel_w=0)
    for i, x in enumerate((-2.0, -1.2, -0.4, 0.4, 1.2, 2.0)):
        for sy in (-0.5, 0.5):
            cyl("Plate" + str(i) + str(sy), (x, sy, 0.89), 0.19, 0.025, m["plaster"], verts=20, bevel_w=0.01)
            cyl("PlateRim" + str(i) + str(sy), (x, sy, 0.895), 0.15, 0.03, m["gold"], verts=20, bevel_w=0.005)
            cyl("GobletStem" + str(i) + str(sy), (x + 0.24, sy * 1.45, 0.93), 0.025, 0.16, m["brass"], verts=8, bevel_w=0)
            cyl("GobletCup" + str(i) + str(sy), (x + 0.24, sy * 1.45, 1.06), 0.07, 0.13, m["brass"], r2=0.09, verts=12, bevel_w=0.01)
            for dx in (-0.24, 0.24):
                cube("Cutlery" + str(i) + str(sy) + str(dx), (x + dx, sy * 1.5, 0.895), (0.022, 0.23, 0.022), m["brass"], bevel_w=0.004)
        if i % 2 == 0:
            candelabra_tall(f"TableCand{i}", (x, 0, 0.88), h=0.75, arms=3, scale=0.7)
    m["bottle_green"] = mat("U_bottle_green", "#1a2c22", roughness=0.2, metallic=0.15)
    for x in (-1.6, 1.55):
        cyl("WineBottle" + str(x), (x, 0.18, 1.02), 0.07, 0.28, m["bottle_green"], verts=12, bevel_w=0.015)
        cyl("WineNeck" + str(x), (x, 0.18, 1.21), 0.035, 0.16, m["bottle_green"], verts=10, bevel_w=0.01)
        cyl("WineCork" + str(x), (x, 0.18, 1.31), 0.028, 0.06, m["wood_old"], verts=8, bevel_w=0)
    for i, x in enumerate((-1.8, 0, 1.8)):
        for sy in (-1.0, 1.0):
            chair_at(f"ChairA{i}{sy}", (x, sy), facing=-sy, mat_velvet="velvet_red")
    for sx in (-3.05, 3.05):
        chair_at(f"ChairEnd{sx}", (sx, 0), facing=-sx, mat_velvet="velvet_red")
    export_asset("dining_table")


def build_chair():
    reset()
    chair_at("Chair", (0, 0), facing=1, mat_velvet="velvet_red")
    export_asset("chair")


def build_sofa():
    reset()
    m = M()
    cube("SofaBase", (0, 0, 0.42), (2.5, 0.94, 0.36), m["wood_dark"], bevel_w=0.06)
    cube("SofaSeat", (0, 0.02, 0.62), (2.25, 0.85, 0.22), m["velvet_red"], bevel_w=0.09)
    cube("SofaBack", (0, -0.35, 1.07), (2.35, 0.24, 0.96), m["velvet_red"], bevel_w=0.1, rot=(math.radians(-8), 0, 0))
    cube("SofaBackFrame", (0, -0.48, 1.48), (2.55, 0.16, 0.22), m["wood_dark"], bevel_w=0.06)
    for sx in (-1.2, 1.2):
        cube("SofaArm" + str(sx), (sx, 0, 0.92), (0.26, 0.96, 0.7), m["velvet_red"], bevel_w=0.1)
        cube("SofaArmScroll" + str(sx), (sx, -0.05, 1.27), (0.3, 0.3, 0.3), m["wood_dark"], bevel_w=0.1)
        for sy in (-0.34, 0.34):
            cube("SofaFoot" + str(sx) + str(sy), (sx, sy, 0.14), (0.16, 0.16, 0.28), m["wood_dark"], bevel_w=0.04)
            sphere("SofaFootBall" + str(sx) + str(sy), (sx, sy, 0.06), 0.085, m["brass"], segs=10, rings=6)
    for sx in (-1.0, 0, 1.0):
        cube("SofaBackButton" + str(sx), (sx, -0.22, 1.14), (0.06, 0.05, 0.06), m["gold"], bevel_w=0.01)
    for sx in (-0.68, 0.68):
        cube("SofaCushion" + str(sx), (sx, 0.08, 0.82), (0.6, 0.48, 0.12), m["velvet_green"] if sx < 0 else m["velvet_blue"], rot=(0, 0.12, 0.2), bevel_w=0.07)
    cube("SofaThrow", (0.55, 0.1, 0.75), (0.6, 0.86, 0.05), m["gold"], rot=(0, 0, -0.16), bevel_w=0.02)
    export_asset("sofa")


def build_fireplace():
    reset()
    m = M()
    cube("FPBase", (0, 0, 0.16), (3.8, 0.9, 0.32), m["stone_light"], bevel_w=0.06)
    for sx in (-1.3, 1.3):
        cube("FPPillar" + str(sx), (sx, 0, 0.9), (0.62, 0.72, 1.3), m["stone"], bevel_w=0.08)
        cube("FPPilaster" + str(sx), (sx * 1.07, -0.39, 0.95), (0.19, 0.08, 1.14), m["stone_light"], bevel_w=0.025)
    cube("FPMantel", (0, 0, 1.64), (3.55, 0.86, 0.26), m["stone_light"], bevel_w=0.08)
    cube("FPMantelTop", (0, 0, 1.83), (3.9, 1.0, 0.12), m["stone_light"], bevel_w=0.06)
    cube("FPBack", (0, 0.1, 0.92), (2.1, 0.2, 1.25), m["charred"], bevel_w=0.04)
    cube("FPHearth", (0, -0.05, 0.44), (2.15, 0.7, 0.07), m["stone_dark"], bevel_w=0.02)
    for i, ang in enumerate((-0.35, 0.25, 0.0)):
        cyl_between("FPLog" + str(i), (-0.55 + i * 0.2, -0.16, 0.22 + i * 0.07), (0.15 + i * 0.25, 0.02, 0.23 + i * 0.06), 0.09, m["bark"], verts=9)
    for i in range(5):
        sphere("FPEmber" + str(i), (-0.36 + i * 0.18, -0.03 + 0.05 * (i % 2), 0.17 + 0.04 * (i % 3)), 0.08, m["warm"], scale=(1.3, 0.9, 0.6), segs=8, rings=6)
    cyl("PokerRod", (1.55, -0.2, 0.65), 0.025, 1.1, m["iron"], rot=(0.2, 0.4, 0), verts=6)
    for sx in (-1.35, 1.35):
        candelabra_tall("MantelCandle" + str(sx), (sx, 0.1, 1.89), h=0.48, arms=1, scale=0.6)
    cube("MantelClockBody", (0, 0.08, 2.12), (0.56, 0.28, 0.44), m["wood_dark"], bevel_w=0.06)
    cyl("MantelClockFace", (0, -0.07, 2.13), 0.17, 0.05, m["warm_dim"], rot=(math.radians(90), 0, 0), verts=24, bevel_w=0.01)
    torus("MantelClockRim", (0, -0.1, 2.13), 0.18, 0.035, m["gold"], rot=(math.radians(90), 0, 0), major_seg=20, minor_seg=6)
    cube("MantelClockHand", (0.03, -0.13, 2.17), (0.025, 0.025, 0.12), m["iron"], rot=(0, -0.45, 0), bevel_w=0)
    export_asset("fireplace")


def build_bookcase():
    reset()
    m = M()
    w, h, d = 3.6, 3.15, 0.5
    cube("BookcaseBack", (0, d / 2 - 0.05, h / 2), (w, 0.08, h), m["wood_dark"], bevel_w=0.02)
    for sx in (-w / 2, w / 2):
        cube("BookcaseSide" + str(sx), (sx, 0, h / 2), (0.18, d, h), m["wood_dark"], bevel_w=0.04)
        cube("BookcasePilaster" + str(sx), (sx, -d / 2 - 0.02, h / 2), (0.28, 0.12, h), m["wood_dark"], bevel_w=0.04)
        sphere("BookcaseFinial" + str(sx), (sx, 0, h + 0.08), 0.13, m["brass"], segs=12, rings=8)
    cube("BookcaseTop", (0, 0, h), (w + 0.34, d + 0.18, 0.24), m["wood_dark"], bevel_w=0.05)
    cube("BookcaseCrown", (0, 0, h + 0.17), (w * 0.88, d + 0.04, 0.14), m["wood_dark"], bevel_w=0.04)
    shelves = [0.22, 0.88, 1.52, 2.16, 2.78]
    for i, z in enumerate(shelves):
        cube("Shelf" + str(i), (0, 0, z), (w - 0.16, d - 0.07, 0.11), m["wood_dark"], bevel_w=0.03)
        if i < len(shelves) - 1:
            zbase = z + 0.06
            book_row(f"Books{i}a", -w / 2 + 0.2, -0.08, -0.02, zbase, height=0.46, depth=0.3, seed=10 + i)
            book_row(f"Books{i}b", 0.1, w / 2 - 0.2, -0.02, zbase, height=0.46, depth=0.3, seed=30 + i)
            cube("ShelfDiv" + str(i), (0, 0, z + 0.32), (0.08, d - 0.1, 0.64), m["wood_dark"], bevel_w=0.02)
    cube("BookcaseBase", (0, 0, 0.26), (w + 0.25, d + 0.12, 0.32), m["wood_dark"], bevel_w=0.04)
    for sx in (-1.45, -0.48, 0.48, 1.45):
        cube("BookcasePanel" + str(sx), (sx, -d / 2 - 0.01, 0.26), (0.72, 0.06, 0.2), m["wood_old"], bevel_w=0.02)
    export_asset("bookcase")


def build_desk():
    reset()
    m = M()
    cube("DeskTop", (0, 0, 0.86), (2.7, 1.3, 0.13), m["wood_dark"], bevel_w=0.06)
    cube("DeskLeather", (0, -0.06, 0.932), (1.65, 0.86, 0.02), m["velvet_green"], bevel_w=0.02)
    cube("DeskApron", (0, 0, 0.7), (2.42, 1.08, 0.26), m["wood_dark"], bevel_w=0.05)
    for sx in (-1.15, 1.15):
        for sy in (-0.48, 0.48):
            cube("DeskLeg" + str(sx) + str(sy), (sx, sy, 0.4), (0.18, 0.18, 0.68), m["wood_dark"], bevel_w=0.05)
            cube("DeskFoot" + str(sx) + str(sy), (sx, sy, 0.07), (0.24, 0.24, 0.14), m["brass"], bevel_w=0.04)
    for sx in (-0.82, -0.31, 0.31, 0.82):
        cube("DeskDrawer" + str(sx), (sx, -0.57, 0.69), (0.44, 0.05, 0.2), m["wood_old"], bevel_w=0.03)
        sphere("DeskKnob" + str(sx), (sx, -0.61, 0.69), 0.05, m["brass"], segs=10, rings=6)
    for sx in (-1.02, 1.02):
        cube("DeskPedestal" + str(sx), (sx, 0.05, 0.38), (0.55, 0.95, 0.72), m["wood_dark"], bevel_w=0.05)
        for z in (0.22, 0.43, 0.64):
            cube("DeskPedDrawer" + str(sx) + str(z), (sx, -0.45, z), (0.43, 0.05, 0.15), m["wood_old"], bevel_w=0.025)
            sphere("DeskPedKnob" + str(sx) + str(z), (sx, -0.49, z), 0.04, m["brass"], segs=8, rings=6)
    cube("DeskPaper1", (0.25, -0.1, 0.95), (0.56, 0.38, 0.015), m["paper"], rot=(0, 0, 0.12), bevel_w=0)
    cube("DeskPaper2", (-0.5, 0.12, 0.955), (0.45, 0.33, 0.015), m["paper"], rot=(0, 0, -0.15), bevel_w=0)
    cyl("Inkwell", (0.8, 0.12, 1.0), 0.075, 0.16, m["glass"], verts=14, bevel_w=0.02)
    cyl("InkwellTop", (0.8, 0.12, 1.09), 0.04, 0.04, m["brass"], verts=12, bevel_w=0.01)
    cyl_between("Quill", (0.78, 0.1, 1.12), (0.95, 0.02, 1.65), 0.016, m["paper"], verts=6, r2=0.035)
    for sx in (-0.92, 0.92):
        cube("OpenBookCover" + str(sx), (sx, 0.1, 0.955), (0.34, 0.44, 0.035), m["wood_dark"], rot=(0, 0, 0.08 * sx), bevel_w=0.02)
        cube("OpenBookPages" + str(sx), (sx, 0.1, 0.98), (0.31, 0.4, 0.035), m["paper"], rot=(0, 0, 0.08 * sx), bevel_w=0.01)
    candelabra_tall("DeskCandle", (1.12, 0.35, 0.95), h=0.42, arms=1, scale=0.55)
    export_asset("desk")


def build_candelabra():
    reset()
    candelabra_tall("Candelabra", (0, 0, 0), h=1.9, arms=3, scale=1.15)
    export_asset("candelabra")


def build_chandelier():
    reset()
    m = M()
    cyl("ChainTop", (0, 0, -0.25), 0.14, 0.5, m["iron"], verts=12, bevel_w=0.02)
    for z in (-0.68, -0.95, -1.22, -1.49, -1.76, -2.03, -2.3):
        torus("ChChain" + str(z), (0, 0, z), 0.075, 0.022, m["iron"], rot=(math.radians(90), 0, 0), major_seg=12, minor_seg=5)
    cyl("ChBody", (0, 0, -2.95), 0.09, 1.1, m["brass"], verts=12, r2=0.3, bevel_w=0.02)
    sphere("ChBodyTop", (0, 0, -2.5), 0.22, m["brass"], scale=(1, 1, 0.7), segs=14, rings=8)
    sphere("ChBodyBottom", (0, 0, -3.64), 0.31, m["gold"], scale=(1, 1, 0.8), segs=16, rings=10)
    cyl("ChFinial", (0, 0, -4.05), 0.09, 0.55, m["brass"], r2=0.01, verts=10)
    for ring, (rad, z, n) in enumerate([(1.25, -2.95, 8), (0.72, -3.27, 6)]):
        torus("ChRing" + str(ring), (0, 0, z - 0.42), rad, 0.055, m["brass"], major_seg=32, minor_seg=8)
        for i in range(n):
            a = 2 * math.pi * i / n + (0.2 if ring else 0)
            ex, ey, ez = math.cos(a) * rad, math.sin(a) * rad, z - 0.25
            cyl_between(f"ChArm{ring}{i}", (0, 0, z), (ex * 0.62, ey * 0.62, z - 0.17), 0.035, m["brass"], verts=8)
            cyl_between(f"ChArmB{ring}{i}", (ex * 0.62, ey * 0.62, z - 0.17), (ex, ey, ez), 0.035, m["brass"], verts=8)
            cyl(f"ChCup{ring}{i}", (ex, ey, ez + 0.02), 0.105, 0.07, m["brass"], r2=0.16, verts=14, bevel_w=0.015)
            candle(f"ChCandle{ring}{i}", ex, ey, ez + 0.04, height=0.3 if ring == 0 else 0.26, radius=0.04)
            sphere(f"ChCrystal{ring}{i}", (math.cos(a + 0.26) * rad, math.sin(a + 0.26) * rad, z - 0.52), 0.06, m["stained_blue"] if i % 3 else m["glass_clear"], scale=(0.7, 0.7, 1.7), segs=8, rings=6)
    export_asset("chandelier")


def build_canopy_bed():
    reset()
    m = M()
    cube("BedBase", (0, 0, 0.35), (2.25, 2.85, 0.45), m["wood_dark"], bevel_w=0.07)
    cube("BedMattress", (0, 0, 0.68), (2.08, 2.65, 0.26), m["plaster"], bevel_w=0.09)
    cube("BedBlanket", (0, 0.35, 0.83), (2.02, 2.0, 0.12), m["velvet_blue"], bevel_w=0.06)
    cube("BedThrow", (0, 1.25, 0.89), (2.04, 0.45, 0.07), m["gold"], bevel_w=0.03)
    for sx in (-0.52, 0.52):
        cube("BedPillow" + str(sx), (sx, -0.82, 0.93), (0.8, 0.5, 0.22), m["plaster"], rot=(0.15, 0, 0), bevel_w=0.08)
    cube("Headboard", (0, -1.45, 1.05), (2.35, 0.18, 1.35), m["wood_dark"], bevel_w=0.07)
    cube("HeadboardPanel", (0, -1.35, 1.12), (1.65, 0.08, 0.85), m["velvet_red"], bevel_w=0.06)
    cube("HeadboardCrest", (0, -1.45, 1.78), (2.45, 0.22, 0.18), m["wood_dark"], bevel_w=0.06)
    for sx in (-0.55, 0, 0.55):
        sphere("HeadboardMed" + str(sx), (sx, -1.37, 1.16), 0.12, m["gold"] if sx == 0 else m["brass"], scale=(1, 0.3, 1), segs=12, rings=6)
    for sx in (-1.12, 1.12):
        for sy in (-1.4, 1.4):
            cyl("BedPost" + str(sx) + str(sy), (sx, sy, 1.62), 0.075, 2.75, m["wood_dark"], verts=12, bevel_w=0.02, r2=0.055)
            sphere("BedPostFinial" + str(sx) + str(sy), (sx, sy, 3.04), 0.11, m["brass"], segs=12, rings=8)
            torus("BedPostRing" + str(sx) + str(sy), (sx, sy, 2.55), 0.085, 0.025, m["gold"], major_seg=16, minor_seg=6)
    for sy in (-1.4, 1.4):
        cube("CanopyBeam" + str(sy), (0, sy, 2.82), (2.4, 0.14, 0.16), m["wood_dark"], bevel_w=0.04)
    for sx in (-1.12, 1.12):
        cube("CanopySide" + str(sx), (sx, 0, 2.82), (0.14, 2.8, 0.16), m["wood_dark"], bevel_w=0.04)
    cube("CanopyValance", (0, -1.36, 2.56), (2.3, 0.06, 0.5), m["velvet_red"], bevel_w=0.04)
    for k in range(7):
        sphere("ValanceSwag" + str(k), (-0.9 + k * 0.3, -1.4, 2.35), 0.2, m["velvet_red"], scale=(0.8, 0.25, 0.55), segs=8, rings=6)
    for sx in (-1.0, 1.0):
        cube("BedCurtain" + str(sx), (sx, -0.6, 1.75), (0.25, 0.12, 1.65), m["velvet_red"], rot=(0, 0.12 * sx, 0.04), bevel_w=0.05)
        torus("CurtainTie" + str(sx), (sx, -0.62, 1.48), 0.17, 0.035, m["gold"], major_seg=18, minor_seg=6)
        cube("BedCurtainRear" + str(sx), (sx, 1.0, 1.9), (0.22, 0.12, 1.35), m["velvet_blue"], rot=(0, -0.08 * sx, 0), bevel_w=0.05)
    export_asset("canopy_bed")


def build_piano():
    reset()
    m = M()
    cube("PianoCase", (0, 0.1, 1.05), (1.85, 0.82, 0.4), m["wood_dark"], bevel_w=0.06)
    cube("PianoLid", (0, 0.15, 1.62), (1.85, 0.72, 0.06), m["wood_dark"], rot=(math.radians(-24), 0, 0), bevel_w=0.04)
    cyl_between("LidProp", (0.65, 0.42, 1.27), (0.65, 0.36, 1.82), 0.025, m["wood_dark"], verts=6)
    cube("KeyboardBed", (0, -0.43, 1.12), (1.6, 0.34, 0.12), m["wood_old"], bevel_w=0.03)
    for i in range(18):
        x = -0.72 + i * 0.084
        cube("WhiteKey" + str(i), (x, -0.59, 1.2), (0.074, 0.27, 0.045), m["plaster"], bevel_w=0.008)
        if i % 7 not in (2, 6):
            cube("BlackKey" + str(i), (x + 0.04, -0.55, 1.24), (0.04, 0.16, 0.055), m["charred"], bevel_w=0.008)
    cube("KeyFall", (0, -0.6, 1.29), (1.68, 0.09, 0.16), m["wood_dark"], rot=(math.radians(-25), 0, 0), bevel_w=0.03)
    for sx in (-0.78, 0.78):
        for sy in (-0.28, 0.44):
            cyl("PianoLeg" + str(sx) + str(sy), (sx, sy, 0.48), 0.065, 1.0, m["wood_dark"], r2=0.045, verts=12, bevel_w=0.02)
            sphere("PianoFoot" + str(sx) + str(sy), (sx, sy, 0.06), 0.075, m["brass"], scale=(1, 1, 0.7), segs=10, rings=6)
    for sx in (-0.18, 0.18):
        cube("Pedal" + str(sx), (sx, -0.36, 0.1), (0.13, 0.28, 0.04), m["brass"], bevel_w=0.02)
    cube("MusicStand", (0, -0.31, 1.55), (0.9, 0.06, 0.5), m["wood_dark"], rot=(math.radians(-12), 0, 0), bevel_w=0.03)
    cube("MusicSheet", (0, -0.37, 1.57), (0.58, 0.025, 0.38), m["paper"], rot=(math.radians(-12), 0, 0.03), bevel_w=0)
    cube("StoolTop", (0, -0.95, 0.54), (0.62, 0.42, 0.1), m["velvet_red"], bevel_w=0.06)
    for sx in (-0.23, 0.23):
        for sy in (-0.10, 0.10):
            cube("StoolLeg" + str(sx) + str(sy), (sx, -0.95 + sy, 0.27), (0.05, 0.05, 0.5), m["wood_dark"], bevel_w=0.02)
    candelabra_tall("PianoCandleL", (-0.78, 0.1, 1.25), h=0.42, arms=1, scale=0.5)
    candelabra_tall("PianoCandleR", (0.78, 0.1, 1.25), h=0.42, arms=1, scale=0.5)
    export_asset("piano")


def build_side_table():
    reset()
    m = M()
    cyl("SideTableTop", (0, 0, 0.79), 0.55, 0.09, m["wood_dark"], verts=28, bevel_w=0.025)
    torus("SideTableGold", (0, 0, 0.78), 0.5, 0.022, m["gold"], major_seg=28, minor_seg=6)
    cyl("SideTableStem", (0, 0, 0.44), 0.085, 0.63, m["wood_dark"], verts=14, bevel_w=0.03, r2=0.055)
    for k in range(3):
        a = 2 * math.pi * k / 3
        cyl_between("SideTableLeg" + str(k), (0, 0, 0.25), (math.cos(a) * 0.43, math.sin(a) * 0.43, 0.03), 0.05, m["wood_dark"], verts=10, r2=0.035)
        sphere("SideTableFoot" + str(k), (math.cos(a) * 0.445, math.sin(a) * 0.445, 0.035), 0.07, m["brass"], scale=(1, 1, 0.6), segs=8, rings=6)
    export_asset("side_table")


def build_mirror_stand():
    reset()
    m = M()
    m["mirror"] = mat("U_mirror", "#9aa8aa", metallic=1.0, roughness=0.08)
    cube("MTop", (0, 0, 0.8), (1.6, 0.6, 0.1), m["wood_dark"], bevel_w=0.05)
    for sx in (-0.65, 0.65):
        for sy in (-0.2, 0.2):
            cube("MLeg" + str(sx) + str(sy), (sx, sy, 0.4), (0.11, 0.11, 0.72), m["wood_dark"], bevel_w=0.03)
    cube("MFrameBack", (0, 0.23, 1.65), (1.25, 0.12, 1.6), m["wood_dark"], bevel_w=0.06)
    torus("MFrameOval", (0, 0.13, 1.67), 0.58, 0.09, m["gold"], rot=(math.radians(90), 0, 0), major_seg=40, minor_seg=8)
    cyl("MMirror", (0, 0.145, 1.67), 0.52, 0.06, m["mirror"], rot=(math.radians(90), 0, 0), verts=36, bevel_w=0)
    sphere("MTopCrest", (0, 0.16, 2.36), 0.16, m["gold"], scale=(1.4, 0.5, 0.8), segs=12, rings=8)
    for sx in (-0.52, 0.52):
        cyl("MCandleBase" + str(sx), (sx, -0.1, 0.9), 0.085, 0.12, m["brass"], verts=14, bevel_w=0.02)
        candle("MCandle" + str(sx), sx, -0.1, 0.96, height=0.24, radius=0.035)
    cube("MDrawer", (0, -0.31, 0.71), (1.3, 0.05, 0.2), m["wood_old"], bevel_w=0.03)
    for sx in (-0.36, 0.36):
        sphere("MKnob" + str(sx), (sx, -0.35, 0.71), 0.05, m["brass"], segs=8, rings=6)
    export_asset("mirror_stand")


if __name__ == "__main__":
    build_grandfather_clock()
    build_dining_table()
    build_chair()
    build_sofa()
    build_fireplace()
    build_bookcase()
    build_desk()
    build_candelabra()
    build_chandelier()
    build_canopy_bed()
    build_piano()
    build_side_table()
    build_mirror_stand()
    print("FURNITURE PROPS DONE")
