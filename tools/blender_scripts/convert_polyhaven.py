"""把下载的 Poly Haven CC0 glTF 模型规范化后导出为游戏使用的 GLB。
用法：blender.exe --background --python convert_polyhaven.py -- spec.json
spec 每项：{asset, src, out, target:[宽,高,深](Three/米), pivot:'floor'|'top', name?}
在 Blender 里：X=宽，Y=深，Z=高；导出后 Y 轴映射为 Three 的高度轴。
"""
import bpy, sys, json, os, math


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def main():
    args = sys.argv[sys.argv.index('--') + 1:]
    specs = json.load(open(args[0], encoding='utf-8-sig'))
    outdir = os.path.join(r'D:\AI\NocturneManor\game', 'assets', 'models')
    os.makedirs(outdir, exist_ok=True)
    for spec in specs:
        reset()
        src = spec['src']
        if not os.path.isabs(src):
            src = os.path.join(r'D:\AI\NocturneManor', src)
        bpy.ops.import_scene.gltf(filepath=src)
        objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        if not objs:
            print('SKIP no meshes', spec['asset']); continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        try:
            bpy.ops.object.make_single_user(type='SELECTED_OBJECTS', object=True, obdata=True, material=True, image=True)
        except Exception as e:
            print('make_single_user warn', e)
        bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        bpy.ops.object.join()
        obj = bpy.context.view_layer.objects.active
        mesh = obj.data
        xs = [v.co.x for v in mesh.vertices]; ys = [v.co.y for v in mesh.vertices]; zs = [v.co.z for v in mesh.vertices]
        minx, maxx = min(xs), max(xs); miny, maxy = min(ys), max(ys); minz, maxz = min(zs), max(zs)
        cx = (minx + maxx) / 2; cy = (miny + maxy) / 2
        tw, th, td = spec['target']  # Three width, height, depth
        sx = tw / max(1e-5, maxx - minx)
        sy = td / max(1e-5, maxy - miny)
        sz = th / max(1e-5, maxz - minz)
        base = maxz if spec.get('pivot', 'floor') == 'top' else minz
        rot = math.radians(spec.get('rotate_z', 0) or 0)
        cr, sr = math.cos(rot), math.sin(rot)
        for v in mesh.vertices:
            px = (v.co.x - cx) * sx
            py = (v.co.y - cy) * sy
            v.co.x = px * cr - py * sr
            v.co.y = px * sr + py * cr
            v.co.z = (v.co.z - base) * sz
        mesh.update()
        obj.name = spec.get('name', spec['asset'] + '_ph')
        mesh.name = obj.name + '_mesh'
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True); bpy.context.view_layer.objects.active = obj
        out = os.path.join(outdir, spec['out'])
        bpy.ops.export_scene.gltf(
            filepath=out, export_format='GLB', use_selection=True, export_apply=True,
            export_yup=True, export_image_format='AUTO', export_materials='EXPORT',
            export_normals=True, export_texcoords=True, export_tangents=False,
            export_cameras=False, export_lights=False, export_animations=False,
        )
        print(f"EXPORTED {spec['asset']} -> {spec['out']} ({os.path.getsize(out)//1024} KB) tris~{len(mesh.polygons)} target={spec['target']} pivot={spec.get('pivot','floor')}", flush=True)


if __name__ == '__main__':
    main()
