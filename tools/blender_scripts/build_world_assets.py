"""Blender 场景资产：黑棘庄园、教堂、圣奥班镇屋、驿车、喷泉、枯树、古井、温室、驳船。
运行：blender --background --python build_world_assets.py
"""
import bpy
import math
import random
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *


def M():
    return {
        "stone": mat("U_stone", "#7e7a70", roughness=0.9),
        "stone_light": mat("U_stone_light", "#a59f90", roughness=0.88),
        "stone_dark": mat("U_stone_dark", "#44454a", roughness=0.92),
        "stone_moss": mat("U_stone_moss", "#4c5646", roughness=0.95),
        "brick": mat("U_brick", "#644033", roughness=0.9),
        "plaster": mat("U_plaster", "#9b8a70", roughness=0.86),
        "plaster_blue": mat("U_plaster_blue", "#596768", roughness=0.86),
        "plaster_ochre": mat("U_plaster_ochre", "#9a8055", roughness=0.86),
        "slate": mat("U_slate", "#2e3a45", roughness=0.72),
        "roof": mat("U_roof", "#222a31", roughness=0.75),
        "roof_red": mat("U_roof_red", "#482d2b", roughness=0.82),
        "charred": mat("U_charred", "#121110", roughness=0.95),
        "wood_dark": mat("U_wood_dark", "#2a1d16", roughness=0.7),
        "wood_old": mat("U_wood_old", "#553a28", roughness=0.78),
        "wood_oak": mat("U_wood_oak", "#6d4f32", roughness=0.75),
        "iron": mat("U_iron", "#15191f", metallic=0.8, roughness=0.45),
        "brass": mat("U_brass", "#a17d3f", metallic=0.9, roughness=0.32),
        "bronze": mat("U_bronze", "#6b5734", metallic=0.85, roughness=0.42),
        "gold": mat("U_gold", "#c7a355", metallic=1.0, roughness=0.3),
        "glass": mat("U_glass", "#1b3547", metallic=0.25, roughness=0.1),
        "glass_clear": mat("U_glass_clear", "#8eafbb", metallic=0.1, roughness=0.08, alpha=0.25),
        "warm": mat("U_emissive_warm", "#ffd48a", emission="#ffb75c", emission_strength=4.0),
        "warm_dim": mat("U_emissive_dim", "#d29a56", emission="#ff9c4b", emission_strength=1.5),
        "blue_glow": mat("U_emissive_blue", "#6e9cbc", emission="#5a8eb5", emission_strength=1.6),
        "red_glow": mat("U_emissive_red", "#a92c37", emission="#9e1b2b", emission_strength=3.5),
        "stained_red": mat("U_stained_red", "#7e141f", emission="#63101a", emission_strength=1.2),
        "stained_blue": mat("U_stained_blue", "#173b61", emission="#183c65", emission_strength=1.2),
        "stained_gold": mat("U_stained_gold", "#b58a3e", emission="#a8762f", emission_strength=1.2),
        "stained_green": mat("U_stained_green", "#224e3c", emission="#1d4536", emission_strength=1.0),
        "wax": mat("U_wax", "#e9dcc0", roughness=0.55),
        "velvet_red": mat("U_velvet_red", "#55131a", roughness=0.9),
        "velvet_blue": mat("U_velvet_blue", "#192b45", roughness=0.9),
        "velvet_green": mat("U_velvet_green", "#233426", roughness=0.9),
        "horse": mat("U_horse", "#121214", roughness=0.55),
        "bark": mat("U_bark", "#3c3127", roughness=0.96),
        "leaf": mat("U_leaf", "#30452c", roughness=0.9),
        "soil": mat("U_soil", "#272018", roughness=1.0),
        "water": mat("U_water", "#112830", metallic=0.25, roughness=0.16),
        "rope": mat("U_rope", "#877553", roughness=0.9),
        "paper": mat("U_paper", "#c9bca0", roughness=0.9),
        "canvas": mat("U_canvas", "#867d67", roughness=0.95),
    }


def fwin(x, y, z, w=1.05, h=1.75, pane="warm", sill=True, arched=False, bars=True, name="win"):
    """Facade window facing -Y. y is front plane."""
    m = M()
    frame = m["stone_light"] if pane != "charred" else m["charred"]
    if pane == "dark":
        pm = m["glass"]
    elif pane == "charred":
        pm = m["charred"]
    else:
        pm = m[pane] if isinstance(pane, str) else pane
    # recess / pane
    cube(name + "_pane", (x, y - 0.035, z), (w, 0.06, h), pm, bevel_w=0)
    if arched:
        cyl(name + "_arch", (x, y - 0.04, z + h / 2), w / 2, 0.06, pm, rot=(math.radians(90), 0, 0), verts=20, bevel_w=0)
        torus(name + "_archrim", (x, y - 0.09, z + h / 2), w / 2 + 0.06, 0.09, frame, rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=6)
    # frame bars
    fw = 0.11
    frame_m = m["wood_dark"] if pane != "charred" else m["charred"]
    cube(name + "_fl", (x - w / 2 - 0.03, y - 0.09, z), (fw, 0.16, h + 0.18), frame_m, bevel_w=0.01)
    cube(name + "_fr", (x + w / 2 + 0.03, y - 0.09, z), (fw, 0.16, h + 0.18), frame_m, bevel_w=0.01)
    cube(name + "_ft", (x, y - 0.09, z + h / 2 + 0.03), (w + 0.16, 0.16, fw), frame_m, bevel_w=0.01)
    cube(name + "_fb", (x, y - 0.09, z - h / 2 - 0.03), (w + 0.16, 0.2, fw + 0.02), frame_m, bevel_w=0.01)
    if bars:
        cube(name + "_mv", (x, y - 0.1, z), (0.045, 0.12, h), frame_m, bevel_w=0)
        cube(name + "_mh", (x, y - 0.1, z + h * 0.12), (w, 0.12, 0.045), frame_m, bevel_w=0)
    if sill:
        cube(name + "_sill", (x, y - 0.16, z - h / 2 - 0.12), (w + 0.42, 0.34, 0.14), m["stone_light"], bevel_w=0.025)
        cube(name + "_lintel", (x, y - 0.13, z + h / 2 + 0.13), (w + 0.34, 0.28, 0.13), m["stone_light"], bevel_w=0.025)
    return


def tower_window(x, y, z, r=0.36, h=1.35, pane="blue_glow", name="tw"):
    m = M()
    pm = m[pane] if isinstance(pane, str) else pane
    cube(name + "_p", (x, y - 0.035, z), (r * 1.2, 0.06, h), pm, bevel_w=0)
    cyl(name + "_top", (x, y - 0.04, z + h / 2), r * 0.6, 0.06, pm, rot=(math.radians(90), 0, 0), verts=16, bevel_w=0)
    cube(name + "_b", (x, y - 0.1, z - h / 2 - 0.06), (r * 1.6, 0.22, 0.11), m["stone_light"], bevel_w=0.02)


def build_manor():
    reset()
    m = M()
    # ground plinth & front terrace
    cube("Plinth", (0, 0.5, 0.16), (32.6, 14.6, 0.32), m["stone_dark"], bevel_w=0.08)
    # central block & wings
    cube("Center", (0, 0.5, 5.0), (16, 13, 10), m["stone"], bevel_w=0.12)
    cube("WingL", (-12.6, 1.2, 4.0), (9.4, 11.4, 8), m["stone"], bevel_w=0.12)
    cube("WingR", (12.6, 1.2, 4.0), (9.4, 11.4, 8), m["charred"], bevel_w=0.12)
    # quoins / horizontal stone courses
    for z in (3.35, 6.45, 9.72):
        cube("BandC", (0, -6.06, z), (16.35, 0.36, 0.28), m["stone_light"], bevel_w=0.05)
    for z in (2.75, 5.35, 7.7):
        cube("BandL", (-12.6, -4.55, z), (9.55, 0.32, 0.24), m["stone_light"], bevel_w=0.04)
        cube("BandR", (12.6, -4.55, z), (9.55, 0.32, 0.24), m["stone_dark"], bevel_w=0.04)
    # corner pilasters
    for x in (-7.65, 7.65, -17.1, -8.1, 8.1, 17.1):
        cube("Pilaster", (x, -6.0 if abs(x) < 8 else -4.45, 5.0 if abs(x) < 8 else 4.0), (0.45, 0.34, 9.8 if abs(x) < 8 else 7.8), m["stone_light"] if abs(x) < 8 or x < 0 else m["stone_dark"], bevel_w=0.05)
    # roofs
    gable("RoofC", (0, 0.5, 10), 16.3, 13.3, 4.5, m["roof"], ridge="x", overhang=0.35)
    gable("RoofL", (-12.6, 1.2, 8), 9.7, 11.6, 3.4, m["slate"], ridge="x", overhang=0.35)
    gable("RoofR", (12.6, 1.2, 8), 9.7, 11.6, 2.2, m["charred"], ridge="x", overhang=0.25)
    # ridge ornaments
    for x in (-7.8, 7.8):
        cube("RidgeCrest", (x, 0.5, 14.55), (0.45, 0.55, 0.75), m["slate"], bevel_w=0.08)
    for x in (-17, -8.2):
        cube("RidgeL", (x, 1.2, 11.45), (0.36, 0.42, 0.55), m["slate"], bevel_w=0.06)
    # front dormers
    for i, x in enumerate((-5.2, -2.2, 2.2, 5.2)):
        cube("Dormer", (x, -2.3, 11.05), (1.7, 1.7, 1.55), m["stone_light"], bevel_w=0.06)
        gable("DormerRoof", (x, -2.3, 11.82), 1.95, 1.95, 0.9, m["slate"], ridge="y", overhang=0.15)
        fwin(x, -3.18, 11.08, w=0.72, h=0.95, pane="warm_dim" if i != 2 else "dark", sill=False, bars=False, name="dormwin")
    # chimneys
    for i, (x, y, z, h) in enumerate([(-6.8, 2.0, 12.8, 3.0), (6.8, 2.2, 12.8, 2.6), (-14.5, 2.3, 10.2, 2.3), (14.4, 2.2, 9.2, 1.4)]):
        cm = m["charred"] if i == 3 else m["brick"]
        cube(f"Chimney{i}", (x, y, z + h / 2), (0.95, 0.95, h), cm, bevel_w=0.04)
        cube(f"ChimCap{i}", (x, y, z + h + 0.1), (1.22, 1.22, 0.22), m["stone_dark"], bevel_w=0.04)
        for dx in (-0.22, 0.22):
            cyl(f"Pot{i}{dx}", (x + dx, y, z + h + 0.36), 0.13, 0.4, m["brick"], verts=12, bevel_w=0.02)
    # central clock tower above roof
    cube("ClockTower", (0, 1.1, 13.3), (3.6, 3.2, 6.6), m["stone"], bevel_w=0.1)
    cube("ClockTowerCornice", (0, 1.1, 16.48), (4.15, 3.75, 0.28), m["stone_light"], bevel_w=0.05)
    gable("ClockTowerSpire", (0, 1.1, 16.6), 3.9, 3.5, 4.0, m["roof"], ridge="y", overhang=0.1)
    # clock face front (-Y)
    cyl("ClockFaceRim", (0, -0.53, 14.2), 1.08, 0.12, m["gold"], rot=(math.radians(90), 0, 0), verts=36, bevel_w=0.02)
    cyl("ClockFace", (0, -0.61, 14.2), 0.92, 0.08, m["warm_dim"], rot=(math.radians(90), 0, 0), verts=36, bevel_w=0.0)
    for k in range(12):
        a = math.radians(k * 30)
        cube("Tick" + str(k), (math.sin(a) * 0.76, -0.67, 14.2 + math.cos(a) * 0.76), (0.05 if k % 3 else 0.09, 0.04, 0.17), m["iron"], rot=(0, a, 0), bevel_w=0)
    cube("HourHand", (0.15, -0.7, 14.22), (0.08, 0.05, 0.52), m["iron"], rot=(0, math.radians(-24), 0), bevel_w=0.01)
    cube("MinuteHand", (-0.38, -0.72, 14.02), (0.06, 0.05, 0.8), m["iron"], rot=(0, math.radians(78), 0), bevel_w=0.01)
    sphere("ClockHub", (0, -0.74, 14.2), 0.09, m["gold"], segs=12, rings=8)
    tower_window(0, -0.56, 12.1, r=0.45, h=1.65, pane="warm_dim", name="towerwin")
    tower_window(0, -0.56, 16.0, r=0.36, h=0.75, pane="blue_glow", name="towerbelfry")
    # corner round towers
    for side, tx, ty, ty_mat, roof_mat, ph, pane in [(-1, -10.3, -1.6, m["stone"], m["slate"], 14.3, "blue_glow"), (1, 10.3, -1.6, m["charred"], m["charred"], 12.3, "red_glow")]:
        cyl("Tower" + str(side), (tx, ty, ph / 2), 2.55, ph, ty_mat, verts=28, bevel_w=0.08)
        cyl("TowerBelt" + str(side), (tx, ty, ph - 0.5), 2.78, 0.32, m["stone_light"] if side < 0 else m["stone_dark"], verts=28, bevel_w=0.04)
        cyl("TowerBelt2" + str(side), (tx, ty, ph * 0.55), 2.68, 0.24, m["stone_light"] if side < 0 else m["stone_dark"], verts=28, bevel_w=0.04)
        cyl("TowerRoof" + str(side), (tx, ty, ph + 2.4), 2.95, 4.9, roof_mat, verts=28, r2=0.16, bevel_w=0.03)
        cyl("TowerFinial" + str(side), (tx, ty, ph + 5.15), 0.08, 1.2, m["iron"], verts=10, bevel_w=0.0)
        sphere("TowerFinialBall" + str(side), (tx, ty, ph + 4.95), 0.18, m["gold"], segs=12, rings=8)
        for k, (dz, ang) in enumerate([(4.5, 0.0), (8.0, 0.5), (10.8, -0.35)]):
            if side > 0 and k == 1:
                continue
            a = ang
            wx = tx + math.sin(a) * 2.46
            wy = ty - math.cos(a) * 2.46
            cube("TowerWin" + str(side) + str(k), (wx, wy, dz), (0.5, 0.12, 1.2), m[pane], rot=(0, 0, a), bevel_w=0)
            cube("TowerWinSill" + str(side) + str(k), (wx, wy - 0.05, dz - 0.7), (0.8, 0.25, 0.13), m["stone_light"] if side < 0 else m["stone_dark"], rot=(0, 0, a), bevel_w=0.02)
        # crenellations
        for k in range(12):
            a = 2 * math.pi * k / 12
            cube("Crenel" + str(side) + str(k), (tx + math.cos(a) * 2.45, ty + math.sin(a) * 2.45, ph - 0.12), (0.55, 0.5, 0.55), ty_mat, rot=(0, 0, a), bevel_w=0.05)
    # burnt tower exposed beams
    for k in range(5):
        a = k * 0.8
        cyl_between("BurntBeam" + str(k), (10.3 + math.cos(a) * 1.9, -1.6 + math.sin(a) * 1.9, 12.5), (10.3 + math.cos(a + 0.25) * 0.2, -1.6 + math.sin(a + 0.25) * 0.2, 14.3), 0.11, m["wood_dark"], verts=8)
    # central portico
    for x in (-2.75, -0.95, 0.95, 2.75):
        cyl("PorticoColBase", (x, -7.65, 0.35), 0.47, 0.5, m["stone_light"], verts=20, bevel_w=0.05)
        cyl("PorticoCol", (x, -7.65, 2.85), 0.32, 4.5, m["stone_light"], verts=20, bevel_w=0.04)
        cyl("PorticoColCap", (x, -7.65, 5.3), 0.48, 0.36, m["stone_light"], verts=20, bevel_w=0.05)
    cube("PorticoArchitrave", (0, -7.4, 5.65), (7.0, 2.8, 0.5), m["stone"], bevel_w=0.07)
    gable("PorticoPediment", (0, -7.35, 5.9), 7.1, 2.9, 1.55, m["stone_light"], ridge="x", overhang=0.15)
    cyl("PedimentOculus", (0, -8.83, 6.55), 0.36, 0.12, m["warm_dim"], rot=(math.radians(90), 0, 0), verts=24, bevel_w=0.02)
    torus("PedimentOculusRim", (0, -8.92, 6.55), 0.39, 0.08, m["gold"], rot=(math.radians(90), 0, 0), major_seg=24, minor_seg=6)
    # portico roof slab
    cube("PorticoSlab", (0, -7.4, 5.95), (7.3, 3.25, 0.16), m["roof"], bevel_w=0.02)
    # front door & steps
    cube("MainStep3", (0, -8.0, 0.13), (6.8, 1.5, 0.26), m["stone_light"], bevel_w=0.05)
    cube("MainStep2", (0, -7.2, 0.38), (6.0, 1.4, 0.26), m["stone_light"], bevel_w=0.05)
    cube("MainStep1", (0, -6.45, 0.65), (5.2, 1.2, 0.26), m["stone_light"], bevel_w=0.05)
    cube("DoorFrameL", (-1.7, -6.18, 2.3), (0.6, 0.55, 4.4), m["stone_light"], bevel_w=0.06)
    cube("DoorFrameR", (1.7, -6.18, 2.3), (0.6, 0.55, 4.4), m["stone_light"], bevel_w=0.06)
    cube("DoorLintel", (0, -6.18, 4.62), (4.0, 0.6, 0.55), m["stone_light"], bevel_w=0.06)
    cube("MainDoor", (0, -6.12, 2.55), (2.75, 0.26, 4.4), m["wood_dark"], bevel_w=0.06)
    for x in (-0.7, 0.7):
        cube("DoorPanel" + str(x), (x, -6.28, 2.5), (1.15, 0.1, 3.4), m["wood_old"], bevel_w=0.04)
        cube("DoorPanelInset" + str(x), (x, -6.35, 2.7), (0.78, 0.06, 2.6), m["wood_dark"], bevel_w=0.03)
        torus("DoorHandle" + str(x), (x * 0.32, -6.42, 2.25), 0.14, 0.035, m["gold"], rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=6)
    cube("DoorFan", (0, -6.15, 4.86), (3.4, 0.2, 0.42), m["warm_dim"], bevel_w=0.03)
    # stone lanterns by door
    for x in (-2.7, 2.7):
        cube("LanternPost", (x, -7.2, 1.5), (0.24, 0.24, 2.8), m["stone_dark"], bevel_w=0.03)
        cube("LanternBox", (x, -7.2, 3.0), (0.55, 0.55, 0.7), m["warm"], bevel_w=0.03)
        cube("LanternCap", (x, -7.2, 3.42), (0.74, 0.74, 0.14), m["iron"], bevel_w=0.03)
        gable("LanternTop", (x, -7.2, 3.48), 0.72, 0.72, 0.36, m["iron"], ridge="x", overhang=0.02)
    # red banners
    for x in (-2.25, 2.25):
        cube("Banner", (x, -6.35, 7.45), (0.95, 0.04, 3.0), m["velvet_red"], bevel_w=0)
        cube("BannerTrim", (x, -6.39, 8.95), (1.05, 0.05, 0.12), m["gold"], bevel_w=0)
        cube("BannerTrimB", (x, -6.39, 5.98), (1.05, 0.05, 0.12), m["gold"], bevel_w=0)
        cube("BannerStripe", (x, -6.39, 7.45), (0.14, 0.05, 2.7), m["gold"], bevel_w=0)
    # windows: central block
    for row, (z, h, w) in enumerate([(2.25, 2.35, 1.25), (5.15, 2.15, 1.15), (8.1, 1.95, 1.05)]):
        xs = [-6.25, -3.75, 3.75, 6.25] if row == 0 else [-6.25, -3.75, 0.0, 3.75, 6.25]
        for i, x in enumerate(xs):
            if row > 0 and x == 0.0:
                # central balcony door / large window
                fwin(x, -6.02, z + 0.1, w=1.45, h=h + 0.4, pane="warm_dim" if row == 1 else "warm", arched=True, name=f"cwin{row}_{i}")
            else:
                pane = "warm" if (row + i) % 3 != 0 else ("warm_dim" if row != 2 else "blue_glow")
                fwin(x, -6.02, z, w=w, h=h, pane=pane, arched=(row == 1), name=f"cwin{row}_{i}")
    # wings windows
    for side, xs, face_y, pane_list in [(-1, [-15.4, -13.0, -10.6], -4.52, ["warm", "blue_glow", "warm_dim", "dark", "warm_dim"]), (1, [15.4, 13.0, 10.6], -4.52, ["charred", "dark", "charred"])]:
        for row, z in enumerate((2.25, 5.25)):
            for i, x in enumerate(xs):
                pane = pane_list[(row * 3 + i) % len(pane_list)]
                if side > 0 and row == 1 and i == 1:
                    continue
                fwin(x, face_y, z, w=1.05, h=1.95, pane=pane, name=f"wwin{side}_{row}_{i}")
    # burnt bars on east wing
    for k, (x, z) in enumerate([(12.5, 2.2), (15.4, 5.1), (10.6, 5.3)]):
        cube("BurntBoard" + str(k), (x, -4.72, z), (0.22, 0.12, 2.2), m["charred"], rot=(0, 0.35 * (-1 if k % 2 else 1), 0), bevel_w=0.02)
    # balcony
    cube("BalconySlab", (0, -6.78, 4.0), (4.4, 1.5, 0.22), m["stone_light"], bevel_w=0.05)
    for bx in (-2.0, -1.33, -0.66, 0, 0.66, 1.33, 2.0):
        cyl("Baluster", (bx, -7.46, 4.48), 0.035, 0.85, m["iron"], verts=8, bevel_w=0)
    cube("BalconyRail", (0, -7.46, 4.94), (4.3, 0.09, 0.09), m["iron"], bevel_w=0.02)
    cube("BalconyRail2", (0, -7.46, 4.2), (4.3, 0.07, 0.07), m["iron"], bevel_w=0.02)
    for bx in (-2.15, 2.15):
        cube("BalconySideRail", (bx, -6.8, 4.54), (0.07, 1.35, 0.07), m["iron"], bevel_w=0.02)
    # stone garlands / emblem over door
    torus("EmblemRing", (0, -6.25, 5.42), 0.48, 0.08, m["gold"], rot=(math.radians(90), 0, 0), major_seg=24, minor_seg=6)
    sphere("EmblemGem", (0, -6.31, 5.42), 0.18, m["stained_red"], segs=10, rings=8)
    # ivy on left wing
    for k in range(6):
        x0 = -16.6 + k * 0.55
        pts = [(x0, -4.8, 0.4), (x0 + 0.3, -4.82, 2.1), (x0 - 0.2, -4.82, 3.7), (x0 + 0.45, -4.8, 5.5 - k * 0.25)]
        for j in range(len(pts) - 1):
            cyl_between(f"Ivy{k}_{j}", pts[j], pts[j + 1], 0.05, m["leaf"], verts=6)
        for j in range(5):
            sphere(f"IvyLeaf{k}_{j}", (x0 + (-0.5 + j * 0.25), -4.88, 1.2 + j * 0.8), 0.2, m["leaf"], scale=(1.0, 0.25, 0.55), segs=8, rings=6)
    export_asset("manor_exterior")


def build_church():
    reset()
    m = M()
    cube("ChurchPlinth", (0, 0, 0.16), (14, 23, 0.32), m["stone_dark"], bevel_w=0.08)
    cube("Nave", (0, 0.4, 4.0), (10, 18.5, 8), m["stone"], bevel_w=0.12)
    gable("NaveRoof", (0, 0.4, 8.0), 10.4, 18.8, 4.4, m["slate"], ridge="y", overhang=0.35)
    cube("FrontBlock", (0, -9.9, 5.1), (12.2, 1.1, 10.2), m["stone"], bevel_w=0.1)
    # front gable pediment
    mesh_obj("FrontGable", [(-6.1, -10.5, 10.2), (6.1, -10.5, 10.2), (0, -10.5, 13.4)], [(0, 1, 2)], m["stone"])
    gable("FrontRoofEdge", (0, -10.6, 10.2), 12.5, 1.4, 3.35, m["slate"], ridge="y", overhang=0.0)
    # towers
    for side, x in [(-1, -4.75), (1, 4.75)]:
        cube("Tower" + str(side), (x, -10.3, 8.0), (3.2, 3.2, 16), m["stone"], bevel_w=0.12)
        for z in (5.2, 10.4, 15.8):
            cube("TowerBand" + str(side) + str(z), (x, -10.3, z), (3.55, 3.55, 0.28), m["stone_light"], bevel_w=0.05)
        # belfry openings front
        cube("BelfryDark" + str(side), (x, -11.94, 13.2), (1.5, 0.12, 2.5), m["charred"], bevel_w=0.02)
        cyl("BelfryArch" + str(side), (x, -11.96, 14.45), 0.75, 0.12, m["charred"], rot=(math.radians(90), 0, 0), verts=20, bevel_w=0)
        if side > 0:
            cyl("BelfryBell", (x, -12.05, 13.25), 0.52, 0.9, m["brass"], r2=0.3, verts=20, bevel_w=0.02)
            cube("BelfryBellYoke", (x, -12.02, 13.75), (1.5, 0.22, 0.2), m["wood_dark"], bevel_w=0.03)
        # louvres
        for l in range(4):
            cube("Louver" + str(side) + str(l), (x, -12.0, 12.4 + l * 0.52), (1.25, 0.11, 0.1), m["wood_dark"], rot=(0.4, 0, 0), bevel_w=0)
        # spire (4-sided cone)
        cyl("Spire" + str(side), (x, -10.3, 18.6), 2.4, 5.2, m["slate"], verts=4, r2=0.08, rot=(0, 0, math.radians(45)), bevel_w=0.02, smooth=False)
        cyl("SpireCrossV" + str(side), (x, -10.3, 21.6), 0.06, 1.15, m["gold"], verts=8, bevel_w=0)
        cube("SpireCrossH" + str(side), (x, -10.3, 21.8), (0.55, 0.08, 0.08), m["gold"], bevel_w=0)
        tower_window(x, -11.9, 7.4, r=0.45, h=2.1, pane="blue_glow", name="twchurch" + str(side))
        tower_window(x, -11.9, 11.2, r=0.36, h=1.2, pane="blue_glow" if side < 0 else "warm_dim", name="twchurchb" + str(side))
    # rose window
    cyl("RoseBack", (0, -10.59, 8.9), 1.72, 0.14, m["stone_dark"], rot=(math.radians(90), 0, 0), verts=36, bevel_w=0.02)
    cyl("RoseBlue", (0, -10.69, 8.9), 1.46, 0.09, m["stained_blue"], rot=(math.radians(90), 0, 0), verts=36, bevel_w=0)
    cyl("RoseGold", (0, -10.77, 8.9), 0.35, 0.07, m["stained_gold"], rot=(math.radians(90), 0, 0), verts=24, bevel_w=0)
    for k in range(8):
        a = 2 * math.pi * k / 8
        r = 0.88
        cyl("RosePetal" + str(k), (math.cos(a) * r, -10.74, 8.9 + math.sin(a) * r), 0.27, 0.08, m[["stained_red", "stained_green", "stained_gold"][k % 3]], rot=(math.radians(90), 0, 0), verts=16, bevel_w=0)
        cyl_between("RoseSpoke" + str(k), (0, -10.78, 8.9), (math.cos(a) * 1.44, -10.78, 8.9 + math.sin(a) * 1.44), 0.04, m["stone_dark"], verts=6)
    torus("RoseRim", (0, -10.74, 8.9), 1.5, 0.09, m["stone_light"], rot=(math.radians(90), 0, 0), major_seg=36, minor_seg=6)
    # door
    cube("ChurchDoor", (0, -10.58, 2.05), (2.9, 0.28, 3.9), m["wood_dark"], bevel_w=0.07)
    cyl("ChurchDoorArch", (0, -10.58, 4.0), 1.45, 0.28, m["wood_dark"], rot=(math.radians(90), 0, 0), verts=24, bevel_w=0.04)
    for x in (-0.72, 0.72):
        cube("ChurchDoorInset" + str(x), (x, -10.74, 2.2), (1.15, 0.08, 3.2), m["wood_old"], bevel_w=0.04)
        torus("ChurchDoorRing" + str(x), (x * 0.35, -10.82, 2.1), 0.16, 0.035, m["gold"], rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=6)
    for x in (-1.85, 1.85):
        cube("DoorJamb" + str(x), (x, -10.65, 2.6), (0.55, 0.52, 5.2), m["stone_light"], bevel_w=0.06)
    # steps
    for i in range(4):
        cube("ChurchStep" + str(i), (0, -12.1 - i * 0.44, 0.18 + (3 - i) * 0.14), (5.6 + i * 0.5, 0.95, 0.24), m["stone_light"], bevel_w=0.04)
    # side windows & buttresses
    for side, x in [(-1, -5.06), (1, 5.06)]:
        for i, y in enumerate((-6.5, -3.2, 0.1, 3.4, 6.7)):
            cube("SidePane" + str(side) + str(i), (x, y, 4.4), (0.1, 1.35, 3.4), m[["stained_blue", "stained_red", "stained_gold", "stained_green", "stained_blue"][(i + (0 if side < 0 else 2)) % 5]], bevel_w=0)
            # pointed top
            mesh_obj("SideTop" + str(side) + str(i), [
                (x - 0.02 * side, y - 0.68, 6.1), (x - 0.02 * side, y + 0.68, 6.1), (x - 0.02 * side, y, 7.55)
            ], [(0, 1, 2)], m[["stained_red", "stained_gold", "stained_blue"][i % 3]])
            cube("SideMullion" + str(side) + str(i), (x - 0.04 * side, y, 4.6), (0.13, 0.09, 3.1), m["stone_dark"], bevel_w=0)
            cube("SideMullionH" + str(side) + str(i), (x - 0.04 * side, y, 4.5), (0.13, 1.25, 0.09), m["stone_dark"], bevel_w=0)
            cube("Buttress" + str(side) + str(i), (x + side * 0.65, y + 1.6, 3.2), (0.55, 0.75, 6.4), m["stone"], bevel_w=0.05)
            cyl("ButtressCap" + str(side) + str(i), (x + side * 0.65, y + 1.6, 6.55), 0.3, 0.9, m["stone_light"], r2=0.06, verts=4, bevel_w=0.02)
    # apse
    cyl("Apse", (0, 10.8, 4.0), 3.6, 7.4, m["stone"], verts=24, bevel_w=0.08)
    cyl("ApseRoof", (0, 10.8, 9.0), 3.9, 2.6, m["slate"], r2=0.2, verts=24, bevel_w=0.04)
    # small graveyard crosses & headstones outside
    for i, (x, y, s) in enumerate([(-8.5, -4, 0.8), (-9.0, -1.5, 0.65), (-8.2, 1.2, 0.75), (8.5, 2.5, 0.8), (9.2, -2.0, 0.65)]):
        cube("Headstone" + str(i), (x, y, 0.45 * s + 0.2), (0.55 * s, 0.2, 0.9 * s), m["stone_moss"], rot=(0, 0, 0.12 * (-1 if i % 2 else 1)), bevel_w=0.1)
        cyl("HeadstoneTop" + str(i), (x, y, 0.9 * s + 0.2), 0.275 * s, 0.2, m["stone_moss"], rot=(math.radians(90), 0, 0), verts=16, bevel_w=0.03)
    export_asset("church")


def gable_triangle(name, x, y, zbase, w, h, material):
    return mesh_obj(name, [(x - w / 2, y, zbase), (x + w / 2, y, zbase), (x, y, zbase + h)], [(0, 1, 2)], material)


def timber_house(name_, w, d, floors, palette="plaster", roofmat="slate", roof_h=3.0, warm_prob=0.62, seed=1, shop_sign=None, shopfront=False):
    reset()
    m = M()
    rng = random.Random(seed)
    base_h = 2.6
    upper_h = 2.25
    body_h = base_h + upper_h * floors
    front_y = -d / 2
    # ground stone + upper plaster body
    cube(name_ + "_Base", (0, 0, base_h / 2), (w, d, base_h), m["stone"], bevel_w=0.08)
    cube(name_ + "_Upper", (0, 0, base_h + floors * upper_h / 2), (w + 0.15, d + 0.15, floors * upper_h), m[palette], bevel_w=0.07)
    # timber frame on front
    fy = front_y - 0.1
    for x in (-w / 2, -w / 4, 0, w / 4, w / 2):
        cube(name_ + "_BeamV", (x, fy, base_h + floors * upper_h / 2), (0.18, 0.14, floors * upper_h + 0.2), m["wood_dark"], bevel_w=0.025)
    for f in range(floors + 1):
        cube(name_ + "_BeamH", (0, fy, base_h + f * upper_h), (w + 0.2, 0.15, 0.18), m["wood_dark"], bevel_w=0.025)
    for f in range(floors):
        z0 = base_h + f * upper_h
        for x in (-w / 4, w / 4):
            cube(name_ + "_BeamD", (x - w / 8, fy - 0.01, z0 + upper_h / 2), (0.14, 0.12, 1.0), m["wood_dark"], rot=(0, math.radians(32), 0), bevel_w=0.02)
            cube(name_ + "_BeamD2", (x + w / 8, fy - 0.01, z0 + upper_h / 2), (0.14, 0.12, 1.0), m["wood_dark"], rot=(0, math.radians(-32), 0), bevel_w=0.02)
    # roof + gable
    gable(name_ + "_Roof", (0, 0, body_h), w + 0.65, d + 0.9, roof_h, m[roofmat], ridge="y", overhang=0.25)
    gable_triangle(name_ + "_Gable", 0, front_y - 0.26, body_h, w + 0.05, roof_h - 0.25, m[palette])
    # gable beams
    cube(name_ + "_GableBeamV", (0, front_y - 0.33, body_h + roof_h * 0.38), (0.16, 0.12, roof_h * 0.72), m["wood_dark"], bevel_w=0.02)
    for z in (body_h + roof_h * 0.28, body_h + roof_h * 0.66):
        cube(name_ + "_GableBeamH", (0, front_y - 0.33, z), (w * (0.72 if z < body_h + roof_h * 0.5 else 0.46), 0.13, 0.15), m["wood_dark"], bevel_w=0.02)
    # windows upper floors
    for f in range(floors):
        z = base_h + f * upper_h + upper_h * 0.54
        cols = [(-w * 0.31), 0, w * 0.31] if w >= 7.5 else [-w * 0.26, w * 0.26]
        for i, x in enumerate(cols):
            warm = rng.random() < warm_prob
            pane = "warm" if warm else ("warm_dim" if rng.random() < 0.4 else "dark")
            fwin(x, fy - 0.08, z, w=0.82, h=1.05, pane=pane, sill=True, bars=True, name=f"{name_}uw{f}_{i}")
    # ground floor: shop front or door + windows
    if shopfront:
        cube(name_ + "_ShopFrame", (0, fy - 0.05, 1.5), (w - 0.8, 0.22, 2.25), m["wood_dark"], bevel_w=0.06)
        cube(name_ + "_ShopGlassL", (-w * 0.18, fy - 0.2, 1.55), (w * 0.32, 0.09, 1.75), m["warm_dim"], bevel_w=0.02)
        cube(name_ + "_ShopGlassR", (w * 0.18, fy - 0.2, 1.55), (w * 0.32, 0.09, 1.75), m["warm"], bevel_w=0.02)
        for x in (-w * 0.18, w * 0.18):
            cube(name_ + "_ShopMullion", (x, fy - 0.26, 1.55), (0.07, 0.08, 1.8), m["wood_dark"], bevel_w=0)
            cube(name_ + "_ShopMullionH", (x, fy - 0.26, 1.6), (w * 0.32, 0.08, 0.07), m["wood_dark"], bevel_w=0)
        cube(name_ + "_ShopDoor", (0, fy - 0.24, 1.25), (0.85, 0.11, 2.1), m["wood_old"], bevel_w=0.04)
        cube(name_ + "_ShopAwning", (0, fy - 0.7, 2.78), (w - 0.5, 1.2, 0.12), m["velvet_red"] if palette != "velvet_red" else m["velvet_green"], rot=(math.radians(-16), 0, 0), bevel_w=0.02)
    else:
        cube(name_ + "_Door", (-w * 0.22, fy - 0.08, 1.15), (1.05, 0.18, 2.15), m["wood_dark"], bevel_w=0.05)
        cube(name_ + "_DoorInset", (-w * 0.22, fy - 0.2, 1.25), (0.78, 0.06, 1.65), m["wood_old"], bevel_w=0.03)
        torus(name_ + "_DoorKnob", (-w * 0.22 + 0.28, fy - 0.24, 1.15), 0.07, 0.025, m["gold"], rot=(math.radians(90), 0, 0), major_seg=12, minor_seg=6)
        cube(name_ + "_DoorStep", (-w * 0.22, fy - 0.45, 0.12), (1.5, 0.7, 0.24), m["stone_light"], bevel_w=0.04)
        fwin(w * 0.25, fy - 0.08, 1.65, w=1.05, h=1.45, pane="warm_dim" if rng.random() < 0.6 else "warm", name=name_ + "_gw")
    # chimney
    cube(name_ + "_Chimney", (w * 0.28, 0.8, body_h + roof_h * 0.55), (0.8, 0.8, roof_h * 0.95 + 1.2), m["brick"], bevel_w=0.04)
    cube(name_ + "_ChimneyCap", (w * 0.28, 0.8, body_h + roof_h * 1.0 + 1.25), (1.02, 1.02, 0.2), m["stone_dark"], bevel_w=0.04)
    # hanging sign
    if shop_sign:
        sx = w * 0.34
        sy = fy - 0.7
        sz = 3.65
        cube(name_ + "_SignArm", (sx, fy - 0.35, sz + 0.55), (0.12, 1.25, 0.12), m["iron"], bevel_w=0.02)
        cube(name_ + "_SignHang1", (sx - 0.36, sy, sz + 0.35), (0.035, 0.035, 0.4), m["iron"], bevel_w=0)
        cube(name_ + "_SignHang2", (sx + 0.36, sy, sz + 0.35), (0.035, 0.035, 0.4), m["iron"], bevel_w=0)
        cube(name_ + "_SignBoard", (sx, sy, sz - 0.18), (0.92, 0.09, 0.82), m["wood_old"], bevel_w=0.06)
        cube(name_ + "_SignTrim", (sx, sy - 0.06, sz - 0.18), (0.76, 0.05, 0.66), m["wood_dark"], bevel_w=0.04)
        if shop_sign == "clock":
            torus(name_ + "_SignClockRim", (sx, sy - 0.11, sz - 0.18), 0.24, 0.04, m["gold"], rot=(math.radians(90), 0, 0), major_seg=24, minor_seg=6)
            cyl(name_ + "_SignClockFace", (sx, sy - 0.1, sz - 0.18), 0.21, 0.04, m["warm"], rot=(math.radians(90), 0, 0), verts=24, bevel_w=0)
            cube(name_ + "_SignHand1", (sx, sy - 0.14, sz - 0.12), (0.035, 0.03, 0.17), m["iron"], bevel_w=0)
            cube(name_ + "_SignHand2", (sx + 0.06, sy - 0.14, sz - 0.21), (0.035, 0.03, 0.14), m["iron"], rot=(0, math.radians(70), 0), bevel_w=0)
        elif shop_sign == "mug":
            cyl(name_ + "_SignMug", (sx, sy - 0.11, sz - 0.2), 0.18, 0.34, m["gold"], verts=16, bevel_w=0.02)
            torus(name_ + "_SignMugHandle", (sx + 0.22, sy - 0.11, sz - 0.2), 0.12, 0.035, m["gold"], rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=6)
        elif shop_sign == "mortar":
            cyl(name_ + "_SignBowl", (sx, sy - 0.11, sz - 0.25), 0.26, 0.2, m["gold"], r2=0.18, verts=16, bevel_w=0.02)
            cyl_between(name_ + "_SignPestle", (sx - 0.18, sy - 0.12, sz - 0.02), (sx + 0.15, sy - 0.12, sz - 0.28), 0.045, m["gold"], verts=8)
        elif shop_sign == "anchor":
            torus(name_ + "_SignAnc", (sx, sy - 0.12, sz - 0.26), 0.16, 0.04, m["gold"], rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=6)
            cube(name_ + "_SignAncV", (sx, sy - 0.12, sz - 0.18), (0.06, 0.04, 0.42), m["gold"], bevel_w=0)
            cube(name_ + "_SignAncH", (sx, sy - 0.12, sz - 0.1), (0.28, 0.04, 0.055), m["gold"], bevel_w=0)
        else:
            torus(name_ + "_SignRing", (sx, sy - 0.11, sz - 0.18), 0.24, 0.055, m["gold"], rot=(math.radians(90), 0, 0), major_seg=20, minor_seg=6)
    # stone base details: door lantern, shutter small
    cube(name_ + "_BaseLamp", (w * 0.31, fy - 0.24, 2.35), (0.22, 0.22, 0.36), m["warm"], bevel_w=0.03)
    cube(name_ + "_BaseLampCap", (w * 0.31, fy - 0.24, 2.59), (0.32, 0.32, 0.08), m["iron"], bevel_w=0.02)
    cube(name_ + "_BaseLampArm", (w * 0.31, fy - 0.12, 2.8), (0.05, 0.32, 0.05), m["iron"], bevel_w=0.01)
    # a couple of steps for door if non-shopfront
    if not shopfront:
        cube(name_ + "_Threshold", (-w * 0.22, fy - 0.55, 0.1), (1.6, 0.8, 0.2), m["stone_light"], bevel_w=0.04)
    export_asset(name_)


def build_clock_shop_ext():
    timber_house("clock_shop", 7.2, 6.4, 2, palette="plaster_blue", roofmat="slate", roof_h=3.4, seed=47, shop_sign="clock", shopfront=True, warm_prob=0.75)


def build_house_a():
    timber_house("house_a", 8.6, 7.4, 2, palette="plaster_ochre", roofmat="roof_red", roof_h=3.4, seed=11, shop_sign="mug", warm_prob=0.8)


def build_house_b():
    timber_house("house_b", 7.0, 6.4, 2, palette="plaster", roofmat="slate", roof_h=2.9, seed=12, shop_sign="mortar", warm_prob=0.55)


def build_house_c():
    timber_house("house_c", 9.2, 7.0, 3, palette="brick", roofmat="roof_red", roof_h=3.1, seed=13, shop_sign=None, warm_prob=0.5)


def build_house_d():
    timber_house("house_d", 10.5, 7.4, 2, palette="stone", roofmat="slate", roof_h=2.8, seed=14, shop_sign="anchor", warm_prob=0.35)


def wheel(name, x, y, r=0.64, thickness=0.12):
    m = M()
    torus(name + "_rim", (x, y, r), r, 0.07, m["wood_dark"], rot=(0, math.radians(90), 0), major_seg=28, minor_seg=8)
    cyl(name + "_hub", (x, y, r), r * 0.2, thickness + 0.08, m["brass"], rot=(0, math.radians(90), 0), verts=14, bevel_w=0.02)
    for i in range(8):
        a = math.pi * i / 8
        cyl_between(name + f"_spoke{i}", (x, y + math.cos(a) * (r * 0.15), r + math.sin(a) * (r * 0.15)), (x, y + math.cos(a) * (r * 0.9), r + math.sin(a) * (r * 0.9)), 0.035, m["wood_old"], verts=6)


def make_horse(prefix, x, y, z=0.0, scale=1.0):
    m = M()
    # horse facing -Y (front)
    sphere(prefix + "_body", (x, y, 1.25 + z), 0.62, m["horse"], scale=(0.72, 1.45, 0.82), segs=18, rings=12)
    sphere(prefix + "_chest", (x, y - 0.78, 1.3 + z), 0.46, m["horse"], scale=(0.75, 0.8, 1.0), segs=16, rings=10)
    cyl_between(prefix + "_neck", (x, y - 0.8, 1.45 + z), (x, y - 1.28, 2.12 + z), 0.28, m["horse"], verts=12, r2=0.2)
    sphere(prefix + "_head", (x, y - 1.48, 2.24 + z), 0.24, m["horse"], scale=(0.85, 1.35, 1.05), segs=16, rings=10)
    sphere(prefix + "_muzzle", (x, y - 1.77, 2.12 + z), 0.16, m["horse"], scale=(0.8, 1.05, 0.75), segs=12, rings=8)
    for sx in (-0.1, 0.1):
        cyl(prefix + "_ear", (x + sx, y - 1.26, 2.52 + z), 0.045, 0.24, m["horse"], verts=8, r2=0.01)
    # mane
    for i in range(5):
        sphere(prefix + f"_mane{i}", (x, y - 0.94 - i * 0.11, 2.0 + i * 0.06 - i * i * 0.012 + z), 0.15, m["charred"], scale=(0.4, 0.9, 0.7), segs=8, rings=6)
    # legs
    for sx, sy, off in [(-0.32, -0.55, 0), (0.32, -0.55, 0), (-0.32, 0.62, 0), (0.32, 0.62, 0)]:
        cyl_between(prefix + "_legU", (x + sx, y + sy, 0.95 + z), (x + sx, y + sy + 0.06, 0.5 + z), 0.09, m["horse"], verts=8, r2=0.07)
        cyl_between(prefix + "_legL", (x + sx, y + sy + 0.06, 0.5 + z), (x + sx, y + sy, 0.05 + z), 0.065, m["horse"], verts=8, r2=0.075)
        sphere(prefix + "_hoof", (x + sx, y + sy, 0.06 + z), 0.1, m["iron"], scale=(0.9, 1.15, 0.7), segs=8, rings=6)
    # tail
    cyl_between(prefix + "_tail", (x, y + 0.9, 1.42 + z), (x, y + 1.18, 0.8 + z), 0.08, m["charred"], verts=8, r2=0.03)
    # harness
    torus(prefix + "_collar", (x, y - 0.95, 1.75 + z), 0.34, 0.05, m["brass"], rot=(math.radians(48), 0, 0), major_seg=18, minor_seg=6)
    cube(prefix + "_saddle", (x, y, 1.76 + z), (0.56, 0.75, 0.12), m["velvet_red"], bevel_w=0.05)
    cube(prefix + "_bridle", (x, y - 1.48, 2.3 + z), (0.36, 0.08, 0.08), m["brass"], bevel_w=0.02)


def build_carriage():
    reset()
    m = M()
    # coach body: origin at ground center, front toward -Y, total length ~7
    cube("CarriageUnder", (0, 0.25, 0.85), (1.55, 3.4, 0.28), m["wood_dark"], bevel_w=0.08)
    cube("CarriageBody", (0, 0.25, 1.85), (1.67, 3.1, 2.0), m["iron"], bevel_w=0.16)
    cube("CarriageRoof", (0, 0.25, 2.98), (1.8, 3.35, 0.28), m["wood_dark"], bevel_w=0.13)
    cube("CarriageRoofCrown", (0, 0.25, 3.22), (1.25, 2.75, 0.24), m["iron"], bevel_w=0.12)
    # gold trim / panels
    for sx in (-0.85, 0.85):
        cube("CarriageTrim" + str(sx), (sx, 0.25, 1.95), (0.045, 2.5, 0.08), m["gold"], bevel_w=0)
        cube("CarriageTrimLow" + str(sx), (sx, 0.25, 1.02), (0.045, 2.7, 0.1), m["gold"], bevel_w=0)
        cube("CarriagePanel" + str(sx), (sx, 0.3, 1.98), (0.045, 1.05, 0.8), m["velvet_red"], bevel_w=0.02)
        # side windows with curtains
        cube("CarriageWin" + str(sx), (sx * 1.034, 0.35, 2.32), (0.05, 1.35, 0.95), m["glass"], bevel_w=0)
        cube("CarriageCurtain" + str(sx), (sx * 1.036, -0.12, 2.32), (0.055, 0.42, 0.95), m["velvet_red"], bevel_w=0.01)
        cube("CarriageCurtain2" + str(sx), (sx * 1.036, 0.82, 2.32), (0.055, 0.42, 0.95), m["velvet_red"], bevel_w=0.01)
    # rear door / window
    cube("CarriageRearWin", (0, 1.83, 2.25), (1.1, 0.05, 0.92), m["glass"], bevel_w=0)
    cube("CarriageRearCurtainL", (-0.36, 1.86, 2.25), (0.35, 0.055, 0.92), m["velvet_red"], bevel_w=0)
    cube("CarriageRearCurtainR", (0.36, 1.86, 2.25), (0.35, 0.055, 0.92), m["velvet_red"], bevel_w=0)
    # driver's box
    cube("DriverSeat", (0, -1.75, 2.1), (1.45, 0.9, 0.3), m["wood_dark"], bevel_w=0.08)
    cube("DriverBack", (0, -1.42, 2.55), (1.45, 0.18, 0.7), m["wood_dark"], bevel_w=0.06)
    cube("DriverFoot", (0, -2.1, 1.45), (1.25, 0.36, 0.2), m["wood_dark"], bevel_w=0.05)
    for sx in (-0.56, 0.56):
        cyl_between("DriverRail" + str(sx), (sx, -1.8, 2.25), (sx, -1.8, 2.9), 0.035, m["iron"], verts=8)
        sphere("DriverRailTop" + str(sx), (sx, -1.8, 2.92), 0.075, m["gold"], segs=10, rings=8)
    # footboard
    cube("Footboard", (0, -2.3, 1.1), (1.35, 0.6, 0.16), m["wood_dark"], rot=(math.radians(15), 0, 0), bevel_w=0.04)
    # lanterns
    for sx in (-0.93, 0.93):
        cyl_between("LanternArm" + str(sx), (sx, -1.25, 2.5), (sx * 1.33, -1.45, 2.65), 0.035, m["iron"], verts=8)
        cube("LanternFrame" + str(sx), (sx * 1.37, -1.47, 2.46), (0.28, 0.28, 0.42), m["warm"], bevel_w=0.035)
        cube("LanternCapT" + str(sx), (sx * 1.37, -1.47, 2.72), (0.37, 0.37, 0.1), m["iron"], bevel_w=0.03)
        cube("LanternCapB" + str(sx), (sx * 1.37, -1.47, 2.22), (0.34, 0.34, 0.08), m["iron"], bevel_w=0.03)
    # wheels
    for sx in (-0.93, 0.93):
        wheel("FrontWheel" + str(sx), sx, -1.25, r=0.57)
        wheel("RearWheel" + str(sx), sx, 1.25, r=0.68)
    # axles
    for y in (-1.25, 1.25):
        cyl("Axle" + str(y), (0, y, 0.58), 0.07, 2.1, m["iron"], rot=(0, math.radians(90), 0), verts=10)
    # shafts to horses
    for sx in (-0.52, 0.52):
        cyl_between("Shaft" + str(sx), (sx, -2.25, 1.0), (sx, -4.4, 1.3), 0.045, m["wood_dark"], verts=8)
    # horses
    make_horse("HorseL", -0.58, -4.3)
    make_horse("HorseR", 0.58, -4.3)
    # reins
    for sx in (-0.58, 0.58):
        cyl_between("Rein" + str(sx), (sx * 0.5, -2.2, 2.15), (sx, -5.05, 2.35), 0.016, m["rope"], verts=6)
    # luggage on rear
    cube("Trunk", (0, 1.9, 1.25), (1.25, 0.55, 0.6), m["wood_old"], bevel_w=0.08)
    for sx in (-0.42, 0.42):
        cube("TrunkStrap" + str(sx), (sx, 1.9, 1.27), (0.09, 0.6, 0.65), m["brass"], bevel_w=0.02)
    export_asset("carriage")


def build_fountain():
    reset()
    m = M()
    cyl("FountainBase", (0, 0, 0.18), 3.0, 0.36, m["stone_dark"], verts=16, bevel_w=0.07)
    cyl("FountainRing", (0, 0, 0.5), 2.78, 0.3, m["stone"], verts=16, bevel_w=0.07)
    cyl("FountainWater", (0, 0, 0.62), 2.5, 0.04, m["water"], verts=32, bevel_w=0)
    # curb blocks
    for k in range(16):
        a = 2 * math.pi * k / 16
        cube("Curb" + str(k), (math.cos(a) * 2.82, math.sin(a) * 2.82, 0.63), (0.52, 0.32, 0.32), m["stone_light"], rot=(0, 0, a + math.pi / 2), bevel_w=0.05)
    cyl("Pedestal", (0, 0, 1.15), 0.62, 1.15, m["stone"], verts=20, bevel_w=0.06)
    cyl("UpperBowl", (0, 0, 1.85), 0.34, 0.24, m["stone_light"], verts=24, r2=1.25, bevel_w=0.04)
    cyl("UpperWater", (0, 0, 2.02), 1.08, 0.04, m["water"], verts=28, bevel_w=0)
    cyl("UpperStem", (0, 0, 2.35), 0.25, 0.65, m["stone"], verts=16, bevel_w=0.04)
    cyl("TopBowl", (0, 0, 2.72), 0.18, 0.2, m["stone_light"], verts=20, r2=0.68, bevel_w=0.04)
    cyl("TopWater", (0, 0, 2.84), 0.55, 0.03, m["water"], verts=24, bevel_w=0)
    # central finial: urn / bird
    cyl("FinialStem", (0, 0, 3.1), 0.18, 0.5, m["stone"], verts=14, bevel_w=0.03)
    sphere("FinialUrn", (0, 0, 3.55), 0.36, m["stone_light"], scale=(1, 1, 1.25), segs=18, rings=12)
    cyl("FinialSpout", (0, 0, 4.05), 0.14, 0.45, m["stone_light"], r2=0.04, verts=14, bevel_w=0.02)
    # water streams as arcs of small spheres/cylinders
    for k in range(8):
        a = 2 * math.pi * k / 8 + 0.3
        pts = []
        for j in range(5):
            t = j / 4
            rr = 0.35 + 0.8 * t
            zz = 3.05 - 0.95 * t * t
            pts.append((math.cos(a) * rr, math.sin(a) * rr, zz))
        for j in range(4):
            cyl_between(f"Stream{k}_{j}", pts[j], pts[j + 1], 0.028, m["water"], verts=6)
    # side urns
    for sx in (-1.6, 1.6):
        if abs(sx) > 2.7:
            continue
        sphere("UrnSide" + str(sx), (sx, 1.0, 0.92), 0.3, m["stone_light"], scale=(0.8, 0.8, 1.1), segs=12, rings=8)
    export_asset("fountain")


def build_dead_tree():
    reset()
    m = M()
    rng = random.Random(7)
    # roots
    for k in range(6):
        a = 2 * math.pi * k / 6
        cyl_between("Root" + str(k), (0, 0, 0.45), (math.cos(a) * 1.25, math.sin(a) * 1.25, 0.03), 0.18, m["bark"], verts=8, r2=0.05)
    cyl_between("Trunk1", (0, 0, 0.1), (0.25, 0.02, 2.4), 0.42, m["bark"], verts=12, r2=0.28)
    cyl_between("Trunk2", (0.25, 0.02, 2.4), (-0.3, 0.1, 4.25), 0.28, m["bark"], verts=10, r2=0.14)
    start = Vector((-0.3, 0.1, 4.25))

    def branch(p, direction, length, radius, depth):
        d = Vector(direction).normalized()
        end = p + d * length
        cyl_between("Branch", p, end, radius, m["bark"], verts=7, r2=radius * 0.55)
        if depth <= 0:
            return
        for _ in range(2 if depth > 1 else 2):
            nd = (d + Vector((rng.uniform(-0.9, 0.9), rng.uniform(-0.9, 0.9), rng.uniform(0.05, 0.7)))).normalized()
            branch(end, nd, length * rng.uniform(0.58, 0.76), radius * 0.56, depth - 1)
    for i in range(4):
        d = (Vector((math.cos(i * 1.7) * 0.8, math.sin(i * 1.7) * 0.8, 0.65))).normalized()
        branch(start, d, 2.2 + i * 0.12, 0.16, 2)
    # a few top branches
    branch(start, Vector((0.1, 0, 1)), 1.7, 0.15, 2)
    # hanging noose silhouette? Not on tree; keep.
    export_asset("dead_tree")


def build_street_lamp():
    reset()
    m = M()
    cyl("LampBase", (0, 0, 0.25), 0.43, 0.5, m["iron"], verts=12, r2=0.3, bevel_w=0.04)
    cyl("LampBase2", (0, 0, 0.62), 0.28, 0.3, m["iron"], verts=12, bevel_w=0.03)
    cyl("LampPost", (0, 0, 2.6), 0.095, 4.1, m["iron"], verts=12, bevel_w=0.02)
    for z, r in [(1.3, 0.15), (3.1, 0.13), (4.55, 0.16)]:
        torus("LampRing" + str(z), (0, 0, z), r, 0.035, m["brass"], major_seg=16, minor_seg=6)
    # curved bracket arm
    pts = [(0, 0, 4.5), (0.05, 0, 5.0), (0.35, 0, 5.38), (0.82, 0, 5.55), (1.18, 0, 5.45)]
    for i in range(len(pts) - 1):
        cyl_between(f"LampArm{i}", pts[i], pts[i + 1], 0.055, m["iron"], verts=8)
    # lantern
    lx, ly, lz = 1.16, 0, 4.95
    cyl("LampCapTop", (lx, ly, lz + 0.52), 0.32, 0.22, m["iron"], verts=4, r2=0.05, rot=(0, 0, math.radians(45)), bevel_w=0.02, smooth=False)
    cube("LampGlass", (lx, ly, lz), (0.38, 0.38, 0.68), m["warm"], bevel_w=0.04)
    for sx, sy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
        if sx:
            cube("LampBar" + str(sx), (lx + sx * 0.2, ly, lz), (0.045, 0.46, 0.76), m["iron"], bevel_w=0.01)
        else:
            cube("LampBarY" + str(sy), (lx, ly + sy * 0.2, lz), (0.46, 0.045, 0.76), m["iron"], bevel_w=0.01)
    cube("LampBasePlate", (lx, ly, lz - 0.4), (0.48, 0.48, 0.11), m["iron"], bevel_w=0.03)
    cyl("LampCapRing", (lx, ly, lz + 0.36), 0.26, 0.1, m["brass"], verts=8, bevel_w=0.02)
    export_asset("street_lamp")


def build_gate():
    reset()
    m = M()
    for sx in (-1, 1):
        x = sx * 2.75
        cube("PillarBase" + str(sx), (x, 0, 0.35), (1.35, 1.35, 0.7), m["stone_dark"], bevel_w=0.08)
        cube("Pillar" + str(sx), (x, 0, 2.35), (1.05, 1.05, 3.4), m["stone"], bevel_w=0.1)
        cube("PillarCap" + str(sx), (x, 0, 4.15), (1.32, 1.32, 0.28), m["stone_light"], bevel_w=0.06)
        sphere("PillarUrn" + str(sx), (x, 0, 4.65), 0.38, m["stone_light"], scale=(0.9, 0.9, 1.25), segs=14, rings=10)
        cyl("PillarSpike" + str(sx), (x, 0, 5.15), 0.1, 0.4, m["iron"], r2=0.01, verts=8)
    # arch over center
    torus("GateArch", (0, 0, 4.35), 2.72, 0.14, m["iron"], rot=(math.radians(90), 0, 0), major_seg=28, minor_seg=8)
    # arc only lower half? torus full ring has bottom over path; clip not possible; replace with top arch quads via 3 curved boxes? Add two center ornaments instead.
    # remove torus above (not executed)
    # Instead add decorative central crest
    cube("GateCrest", (0, 0, 5.05), (0.9, 0.18, 0.9), m["iron"], rot=(0, math.radians(45), 0), bevel_w=0.04)
    sphere("GateCrestGem", (0, -0.14, 5.05), 0.16, m["stained_red"], segs=12, rings=8)
    # gate leaves (closed) with bars and scrolls
    for sx in (-1, 1):
        hinge = sx * 2.16
        for k in range(7):
            x = hinge - sx * (0.15 + k * 0.29)
            cyl_between("GateBar" + str(sx) + str(k), (x, -0.12, 0.3), (x, -0.12, 3.65 + (0.25 if k % 2 == 0 else 0)), 0.035, m["iron"], verts=8)
            cyl("GateSpear" + str(sx) + str(k), (x, -0.12, 3.9 + (0.25 if k % 2 == 0 else 0)), 0.06, 0.35, m["iron"], r2=0.006, verts=8)
        for z in (0.55, 1.6, 2.8, 3.5):
            cube("GateRail", (hinge - sx * 0.98, -0.12, z), (1.95, 0.075, 0.085), m["iron"], bevel_w=0.02)
        for z in (1.0, 2.1, 3.1):
            torus("GateScroll", (hinge - sx * 0.98, -0.17, z), 0.38, 0.035, m["iron"], rot=(math.radians(90), 0, 0), major_seg=20, minor_seg=6)
        cube("GateSpikeTop", (hinge - sx * 0.98, -0.12, 4.12), (0.1, 0.1, 0.6), m["iron"], rot=(0, math.radians(45), 0), bevel_w=0.02)
    # low stone wall extensions
    for sx in (-1, 1):
        cube("WallExt" + str(sx), (sx * 7.1, 0, 0.75), (7.2, 0.8, 1.5), m["stone"], bevel_w=0.08)
        cube("WallExtCap" + str(sx), (sx * 7.1, 0, 1.56), (7.3, 0.92, 0.18), m["stone_light"], bevel_w=0.05)
        for k in range(1, 9):
            x = sx * (3.5 + k * 0.75)
            cyl_between("WallSpike" + str(sx) + str(k), (x, 0, 1.65), (x, 0, 2.25), 0.035, m["iron"], verts=6, r2=0.005)
    export_asset("gate_arch")


def build_well():
    reset()
    m = M()
    cyl("WellOuter", (0, 0, 0.6), 1.55, 1.2, m["stone"], verts=20, bevel_w=0.05)
    cyl("WellInner", (0, 0, 1.22), 1.05, 0.08, m["water"], verts=20, bevel_w=0)
    torus("WellRim", (0, 0, 1.2), 1.38, 0.26, m["stone_light"], major_seg=28, minor_seg=8)
    for k in range(12):
        a = 2 * math.pi * k / 12
        cube("WellStone" + str(k), (math.cos(a) * 1.56, math.sin(a) * 1.56, 0.62), (0.68, 0.4, 0.42), m["stone_light"] if k % 2 else m["stone"], rot=(0, 0, a + math.pi / 2), bevel_w=0.04)
    # wooden frame
    for sx in (-1.18, 1.18):
        cube("WellPost" + str(sx), (sx, 0, 1.1), (0.2, 0.2, 3.1), m["wood_dark"], bevel_w=0.04)
        cube("WellBrace" + str(sx), (sx * 0.72, 0, 2.72), (0.15, 0.16, 1.05), m["wood_dark"], rot=(0, sx * math.radians(28), 0), bevel_w=0.03)
    cube("WellBeam", (0, 0, 3.12), (3.0, 0.24, 0.24), m["wood_dark"], bevel_w=0.04)
    gable("WellRoof", (0, 0, 3.25), 2.9, 1.8, 0.95, m["roof_red"], ridge="x", overhang=0.2)
    cyl("WellAxle", (0, 0, 2.25), 0.11, 2.9, m["wood_old"], rot=(0, math.radians(90), 0), verts=12, bevel_w=0.02)
    torus("WellDrum", (0, 0, 2.25), 0.28, 0.15, m["wood_old"], rot=(0, math.radians(90), 0), major_seg=18, minor_seg=8)
    cyl_between("WellRope", (0.28, 0, 2.25), (0.3, 0, 0.95), 0.024, m["rope"], verts=6)
    cyl("WellBucket", (0.3, 0, 0.78), 0.23, 0.36, m["wood_old"], r2=0.3, verts=14, bevel_w=0.03)
    torus("WellBucketBand", (0.3, 0, 0.85), 0.25, 0.03, m["iron"], major_seg=16, minor_seg=6)
    cyl("WellCrank", (1.28, 0, 2.25), 0.065, 0.5, m["iron"], rot=(0, math.radians(90), 0), verts=8)
    cyl_between("WellCrankArm", (1.5, 0, 2.25), (1.5, 0, 2.72), 0.04, m["iron"], verts=8)
    sphere("WellCrankKnob", (1.5, 0, 2.76), 0.1, m["wood_dark"], segs=10, rings=8)
    # wild roses
    for k in range(6):
        a = 0.3 + k * 0.92
        px, py = math.cos(a) * 1.75, math.sin(a) * 1.75
        cyl_between("RoseStem" + str(k), (px, py, 0.3), (px + 0.15, py + 0.05, 1.45 + 0.2 * (k % 2)), 0.025, m["leaf"], verts=6)
        for j in range(3):
            sphere("RoseBloom" + str(k) + str(j), (px + 0.05 * j, py, 1.15 + j * 0.16), 0.12, m["stained_red"], scale=(1, 1, 0.75), segs=8, rings=6)
    export_asset("well")


def build_glasshouse():
    reset()
    m = M()
    w, d, h = 8.0, 10.0, 3.0
    cube("GHBase", (0, 0, 0.25), (w + 0.4, d + 0.4, 0.5), m["stone_moss"], bevel_w=0.06)
    # iron frame posts
    for sx in (-1, 1):
        for sy in (-1, 0, 1):
            cube("GHPost", (sx * w / 2, sy * d / 2, h / 2 + 0.4), (0.14, 0.14, h), m["iron"], bevel_w=0.02)
    for sy in (-1, 1):
        for sx in (-0.5, 0, 0.5):
            cube("GHPostF", (sx * w, sy * d / 2, h / 2 + 0.4), (0.12, 0.12, h), m["iron"], bevel_w=0.02)
    # top rails and mid rails
    for z in (1.45, 2.7):
        for sx in (-1, 1):
            cube("GHRailX", (sx * w / 2, 0, z), (0.11, d, 0.11), m["iron"], bevel_w=0.02)
        for sy in (-1, 1):
            cube("GHRailY", (0, sy * d / 2, z), (w, 0.11, 0.11), m["iron"], bevel_w=0.02)
    # roof ridge and rafters
    cube("GHRidge", (0, 0, 5.0), (0.18, d + 0.5, 0.18), m["iron"], bevel_w=0.02)
    for i in range(5):
        y = -d / 2 + i * d / 4
        for sx in (-1, 1):
            cyl_between("GHRafter", (sx * w / 2, y, 2.95), (0, y, 5.0), 0.055, m["iron"], verts=8)
    # glass panels: sides, front, roof; leave some missing
    glass = m["glass_clear"]
    for sx in (-1, 1):
        for i, y in enumerate((-3.2, -1.1, 1.1, 3.2)):
            if sx > 0 and i == 1:
                continue
            cube("GHSideGlass", (sx * w / 2, y, 1.95), (0.05, 2.0, 2.3), glass, bevel_w=0)
        for sy in (-1, 1):
            cube("GHSideGlassShort", (sx * w / 2, sy * d / 2, 2.95), (0.05, 0.04, 0.01), glass, bevel_w=0)
    # front
    for sx in (-1, 1):
        cube("GHFrontGlass", (sx * w / 4 + sx * 0.14, -d / 2, 1.95), (w / 2 - 0.55, 0.05, 2.3), glass, bevel_w=0)
    cube("GHFrontTop", (0, -d / 2, 4.1), (w * 0.7, 0.05, 0.01), glass, bevel_w=0)
    # door gap: replace center with frame only
    for sx in (-1, 1):
        cube("GHDoorPost", (sx * 0.9, -d / 2 - 0.02, 1.45), (0.14, 0.16, 2.4), m["iron"], bevel_w=0.02)
    cube("GHDoorLintel", (0, -d / 2 - 0.02, 2.66), (2.0, 0.16, 0.15), m["iron"], bevel_w=0.02)
    # roof glass
    for sx in (-1, 1):
        for i in range(4):
            y = -3.2 + i * 2.1
            cube("GHRoofGlass", (sx * 1.95, y, 4.02), (4.35, 2.1, 0.04), glass, rot=(0, sx * math.radians(-51), 0), bevel_w=0)
    # broken remaining shards as small triangles/spikes
    for (x, y, z, r) in [(2.5, -3.3, 3.3, 0.35), (-2.8, -2.1, 3.8, 0.4), (2.2, 2.0, 4.1, 0.45)]:
        cube("GHShard", (x, y, z), (0.04, r, r), glass, rot=(0.5, 0.3, 0.2), bevel_w=0)
    # interior planter beds
    for sx in (-1.7, 1.7):
        cube("GHPlanter", (sx, 0, 0.7), (1.1, 7.0, 0.65), m["wood_old"], bevel_w=0.05)
        cube("GHSoil", (sx, 0, 1.04), (0.95, 6.8, 0.08), m["soil"], bevel_w=0)
        for k in range(7):
            sphere("GHPlant", (sx + 0.15 * math.sin(k * 2.1), -2.8 + k * 0.9, 1.28 + 0.15 * (k % 3)), 0.28, m["leaf"], scale=(0.8, 1.0, 1.25), segs=8, rings=6)
    # workbench, pots
    cube("GHBench", (0, 3.5, 1.0), (2.6, 0.8, 0.16), m["wood_old"], bevel_w=0.05)
    for sx in (-1, 1):
        cube("GHBenchLeg" + str(sx), (sx, 3.5, 0.5), (0.15, 0.65, 0.95), m["wood_dark"], bevel_w=0.03)
    for k in range(4):
        cyl("GHPot" + str(k), (-0.8 + k * 0.5, 3.45, 1.35), 0.16, 0.32, m["brick"], r2=0.2, verts=12, bevel_w=0.02)
    export_asset("glasshouse")


def build_barge():
    reset()
    m = M()
    # barge along X, bow at +X
    cube("BargeHull", (0, 0, 0.36), (10.0, 2.7, 0.6), m["wood_dark"], bevel_w=0.15)
    # bow wedge
    mesh_obj("BargeBow", [(5.0, -1.35, 0.06), (5.0, 1.35, 0.06), (5.0, 1.35, 0.66), (5.0, -1.35, 0.66), (6.5, 0, 0.12), (6.45, 0, 0.86)], [(0, 1, 4), (3, 5, 4, 2), (0, 4, 5, 3), (4, 1, 2, 5)], m["wood_dark"])
    cube("BargeDeck", (-0.25, 0, 0.69), (9.5, 2.65, 0.08), m["wood_old"], bevel_w=0.02)
    # hull bands
    for x in (-4.2, -2.1, 0, 2.1, 4.2):
        cube("BargeBand" + str(x), (x, 0, 0.48), (0.11, 2.78, 0.5), m["iron"], bevel_w=0.02)
    # gunwale rails
    for sy in (-1, 1):
        cube("Gunwale" + str(sy), (-0.3, sy * 1.34, 0.8), (9.6, 0.12, 0.16), m["wood_dark"], bevel_w=0.03)
        for i in range(9):
            cyl("RailPost" + str(sy) + str(i), (-4.2 + i * 1.05, sy * 1.34, 0.95), 0.035, 0.5, m["iron"], verts=6)
        cube("TopRail" + str(sy), (-0.3, sy * 1.34, 1.2), (9.6, 0.05, 0.06), m["iron"], bevel_w=0.01)
    # cabin at stern (-X)
    cube("Cabin", (-2.3, 0, 1.52), (4.2, 2.2, 1.65), m["wood_old"], bevel_w=0.08)
    cube("CabinRoof", (-2.3, 0, 2.4), (4.55, 2.5, 0.14), m["roof"], bevel_w=0.04)
    gable("CabinTop", (-2.3, 0, 2.48), 4.45, 2.3, 0.5, m["roof"], ridge="x", overhang=0.08)
    # cabin windows warm
    for sx in (-3.3, -2.0, -0.8):
        cube("CabinWin" + str(sx), (sx, -1.13, 1.7), (0.72, 0.07, 0.66), m["warm_dim"], bevel_w=0.02)
        cube("CabinWinBar" + str(sx), (sx, -1.18, 1.7), (0.05, 0.04, 0.68), m["wood_dark"], bevel_w=0)
        cube("CabinWinBarH" + str(sx), (sx, -1.18, 1.7), (0.72, 0.04, 0.05), m["wood_dark"], bevel_w=0)
    cube("CabinDoor", (0.25, -1.12, 1.38), (0.8, 0.08, 1.36), m["wood_dark"], bevel_w=0.04)
    cube("CabinDoorHandle", (0.45, -1.19, 1.4), (0.08, 0.05, 0.16), m["brass"], bevel_w=0.02)
    # mast, lantern, furled sail
    cyl("Mast", (1.8, 0, 3.2), 0.085, 5.0, m["wood_dark"], verts=10, bevel_w=0.02)
    cyl("Yard", (1.8, 0, 4.35), 0.055, 3.0, m["wood_old"], rot=(math.radians(90), 0, 0), verts=8)
    cyl("SailBundle", (1.8, 0, 4.28), 0.18, 2.6, m["canvas"], rot=(math.radians(90), 0, 0), verts=12, bevel_w=0.03)
    for sy in (-1, 1):
        cyl_between("Rigging" + str(sy), (1.8, 0, 4.8), (5.5, sy * 0.9, 0.9), 0.018, m["rope"], verts=5)
    cyl_between("LanternArm", (1.8, 0, 3.55), (2.5, 0, 3.8), 0.035, m["iron"], verts=6)
    cube("BowLantern", (2.5, 0, 3.5), (0.28, 0.28, 0.38), m["red_glow"], bevel_w=0.03)
    cube("BowLanternCap", (2.5, 0, 3.74), (0.36, 0.36, 0.08), m["iron"], bevel_w=0.02)
    # cargo crates on deck
    for i, (x, y, z, w, h) in enumerate([(3.4, 0.35, 1.02, 1.0, 0.66), (4.35, -0.25, 0.96, 0.85, 0.52), (3.2, -0.55, 1.58, 0.72, 0.46)]):
        cube("CargoCrate" + str(i), (x, y, z), (w, w, h), m["wood_old"], rot=(0, 0, 0.1 * i), bevel_w=0.04)
        cube("CrateBand" + str(i), (x, y, z), (w + 0.04, w + 0.04, 0.09), m["iron"], bevel_w=0.02)
    for i, (x, y) in enumerate([(0.4, 0.6), (5.1, 0.3)]):
        cyl("BargeBarrel" + str(i), (x, y, 1.02), 0.3, 0.62, m["wood_old"], verts=14, bevel_w=0.03)
        for z in (0.83, 1.22):
            torus("BarrelBand", (x, y, z), 0.305, 0.025, m["iron"], major_seg=16, minor_seg=6)
    # mooring rope coil
    torus("RopeCoil", (4.4, 0.8, 0.8), 0.24, 0.075, m["rope"], major_seg=16, minor_seg=6)
    for i in range(3):
        torus("RopeCoil2", (4.4, 0.8, 0.86 + i * 0.05), 0.23, 0.045, m["rope"], major_seg=16, minor_seg=6)
    # water plane? no, client handles canal.
    export_asset("barge")


if __name__ == "__main__":
    build_manor()
    build_church()
    build_clock_shop_ext()
    build_house_a()
    build_house_b()
    build_house_c()
    build_house_d()
    build_carriage()
    build_fountain()
    build_dead_tree()
    build_street_lamp()
    build_gate()
    build_well()
    build_glasshouse()
    build_barge()
    print("WORLD ASSETS DONE")
