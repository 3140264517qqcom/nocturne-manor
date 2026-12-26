"""Blender 建模公共工具。所有坐标均为 Blender：X 左右、Y 纵深（正面朝 -Y）、Z 向上。
导出 glTF 后：Three.js X = X，Y = Z，Z = -Y；因此 Blender 中面朝 -Y 的正面会成为 Three.js 的 +Z 正面。
"""
import bpy
import math
import random
import os
from mathutils import Vector

OUT = r"D:\AI\NocturneManor\game\assets\models"
os.makedirs(OUT, exist_ok=True)
_M = {}
_RNG = random.Random(1789)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _M.clear()
    _RNG.seed(1789)


def _srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _hex(h):
    h = h.lstrip("#")
    return tuple(_srgb_to_linear(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def mat(name, hex_color="#808080", metallic=0.0, roughness=0.65, emission=None, emission_strength=0.0, alpha=1.0):
    if name in _M:
        return _M[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = (*_hex(hex_color), alpha)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    r, g, b = _hex(hex_color)
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        er, eg, eb = _hex(emission)
        bsdf.inputs["Emission Color"].default_value = (er, eg, eb, 1)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "DITHERED"
        m.use_backface_culling = False
    _M[name] = m
    return m


def _link(obj):
    if obj.name not in bpy.context.scene.collection.objects:
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        bpy.context.scene.collection.objects.link(obj)
    return obj


def _activate(obj):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def apply_scale(obj):
    _activate(obj)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def apply_rot(obj):
    _activate(obj)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)


def shade(obj, smooth=True, angle=38):
    _activate(obj)
    try:
        if smooth:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
        else:
            bpy.ops.object.shade_flat()
    except Exception:
        try:
            if smooth:
                bpy.ops.object.shade_smooth()
        except Exception:
            pass
    return obj


def bevel(obj, width=0.025, segments=2):
    if width <= 0:
        return obj
    md = obj.modifiers.new("Bevel", "BEVEL")
    md.width = width
    md.segments = segments
    md.limit_method = "ANGLE"
    md.angle_limit = math.radians(35)
    return obj


def cube(name, loc, dims, material, rot=(0, 0, 0), bevel_w=0.025, smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = dims
    apply_scale(o)
    if material:
        o.data.materials.append(material if not isinstance(material, str) else mat(material))
    if bevel_w:
        bevel(o, bevel_w, 2)
    if smooth:
        shade(o, True)
    return o


def plane(name, loc, w, h, material, rot=(0, 0, 0)):
    """A thin quad on the XZ plane (facing -Y by default). w along X, h along Z."""
    o = cube(name, loc, (w, 0.015, h), material, rot=rot, bevel_w=0)
    return o


def floor_quad(name, loc, w, d, material):
    """Horizontal quad: w along X, d along Y."""
    return cube(name, loc, (w, d, 0.02), material, bevel_w=0)


def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), verts=24, r2=None, bevel_w=0.015, smooth=True):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if material:
        o.data.materials.append(material if not isinstance(material, str) else mat(material))
    if bevel_w:
        bevel(o, bevel_w, 2)
    if smooth:
        shade(o, True, 45)
    return o


def cyl_between(name, p1, p2, radius, material, verts=12, r2=None, bevel_w=0.0):
    p1 = Vector(p1)
    p2 = Vector(p2)
    v = p2 - p1
    length = v.length
    if length < 1e-5:
        length = 0.001
    mid = (p1 + p2) / 2
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=length, location=mid)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=r2, depth=length, location=mid)
    o = bpy.context.active_object
    o.name = name
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = v.to_track_quat("Z", "Y")
    if material:
        o.data.materials.append(material if not isinstance(material, str) else mat(material))
    if bevel_w:
        bevel(o, bevel_w, 2)
    shade(o, True, 45)
    return o


def sphere(name, loc, radius, material, scale=(1, 1, 1), rot=(0, 0, 0), segs=24, rings=16, smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    apply_scale(o)
    if material:
        o.data.materials.append(material if not isinstance(material, str) else mat(material))
    if smooth:
        shade(o, True, 60)
    return o


def torus(name, loc, major, minor, material, rot=(0, 0, 0), major_seg=32, minor_seg=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=major_seg, minor_segments=minor_seg, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if material:
        o.data.materials.append(material if not isinstance(material, str) else mat(material))
    shade(o, True, 60)
    return o


def mesh_obj(name, verts, faces, material, smooth=False):
    me = bpy.data.meshes.new(name + "_mesh")
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if material:
        o.data.materials.append(material if not isinstance(material, str) else mat(material))
    if smooth:
        shade(o, True, 45)
    return o


def gable(name, loc, width, depth, height, material, ridge="x", overhang=0.25):
    """Roof prism. ridge='x': ridge along X (gables at ±X); ridge='y': ridge along Y."""
    w = width / 2 + overhang
    d = depth / 2 + overhang
    x, y, z = loc
    if ridge == "x":
        verts = [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w, 0, height), (w, 0, height)]
        faces = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
    else:
        verts = [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (0, -d, height), (0, d, height)]
        faces = [(0, 1, 4), (2, 3, 5), (0, 4, 5, 3), (1, 2, 5, 4), (0, 3, 2, 1)]
    o = mesh_obj(name, [(vx + x, vy + y, vz + z) for vx, vy, vz in verts], faces, material)
    bevel(o, 0.04, 2)
    return o


def arch(name, loc, width, height, depth, material, rot=(0, 0, 0), seg=12):
    """Filled semicircular arch for door/window tops: cylinder with half depth, axis along Y."""
    o = cyl(name, loc, width / 2, depth, material, rot=(math.radians(90), 0, 0), verts=seg, bevel_w=0.0)
    return o


def join(objs, name, origin=None):
    objs = [o for o in objs if o and o.name in bpy.data.objects]
    if not objs:
        return None
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    if origin is not None:
        bpy.context.scene.cursor.location = origin
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o


def parent_to(child, parent):
    child.parent = parent
    return child


def set_origin(obj, point):
    _activate(obj)
    bpy.context.scene.cursor.location = point
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return obj


def empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.location = loc
    return e


def export_asset(name, selected_only=False, sample=False):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    if selected_only:
        for o in selected_only:
            o.select_set(True)
    else:
        for o in bpy.context.scene.objects:
            if o.type in {"MESH", "EMPTY", "CURVE"}:
                o.select_set(True)
    path = os.path.join(OUT, name + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    tri = 0
    for o in bpy.context.scene.objects:
        if o.type == "MESH":
            o.data.calc_loop_triangles()
            tri += len(o.data.loop_triangles)
    print(f"[GLB] {name}: {tri} tris → {path}")
    return path


def add_array(objs, n, offset, name_prefix=None):
    """Duplicate objects n times by offset (used for windows, bars, teeth)."""
    out = []
    for i in range(n):
        for o in objs:
            c = o.copy()
            c.data = o.data.copy()
            bpy.context.scene.collection.objects.link(c)
            c.location = (o.location.x + offset[0] * i, o.location.y + offset[1] * i, o.location.z + offset[2] * i)
            out.append(c)
    return out


def radial_ring(name, loc, radius, count, mat_fn, z=0.0):
    """Create count items around a circle using builder fn(i, angle)."""
    for i in range(count):
        a = 2 * math.pi * i / count
        mat_fn(i, a, loc[0] + math.cos(a) * radius, loc[1] + math.sin(a) * radius, loc[2] + z)


def candle(name, x, y, z_base, height=0.25, radius=0.035, flame=True, holder=True, mat_wax=None):
    """Blender-space candle standing on z_base; emits flame mesh."""
    wax = mat_wax or mat("U_wax", "#e9dcc0", roughness=0.55)
    cyl(name + "_wax", (x, y, z_base + height / 2), radius, height, wax, verts=12, bevel_w=0.0)
    if holder:
        brass = mat("U_brass", "#9e7a3c", metallic=0.9, roughness=0.35)
        cyl(name + "_cup", (x, y, z_base + 0.02), radius * 2.2, 0.04, brass, verts=14, bevel_w=0.006)
    if flame:
        fm = mat("U_emissive_warm", "#ffd18a", emission="#ffb95c", emission_strength=6.0)
        sphere(name + "_flame", (x, y, z_base + height + 0.08), 0.045, fm, scale=(0.7, 0.7, 1.7), segs=10, rings=8)
    return
