"""下载 Poly Haven CC0 精品模型（glTF + 1K/2K 贴图）作为现有场景的写实升级候选。"""
import json, os, sys, urllib.request, concurrent.futures, time
ROOT = r'D:\AI\NocturneManor'
OUT = os.path.join(ROOT, 'downloads', 'polyhaven_models')
UA = {'User-Agent': 'NocturneManorAssetFetcher/2.0 (Poly Haven CC0)'}

def get(url, retries=4):
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=120) as r: return r.read()
        except Exception as e:
            if i == retries-1: raise
            time.sleep(2 + i*2)

def fetch_model(asset, res='1k'):
    base = os.path.join(OUT, asset); os.makedirs(base, exist_ok=True)
    meta = json.loads(get(f'https://api.polyhaven.com/files/{asset}'))
    g = meta['gltf'][res]['gltf']; files = {g['url'].split('/')[-1]: g['url']}
    for rel, info in g.get('include', {}).items(): files[rel] = info['url']
    total = 0; tris = None
    for rel, url in files.items():
        p = os.path.join(base, rel.replace('/', os.sep)); os.makedirs(os.path.dirname(p), exist_ok=True)
        if not os.path.exists(p) or os.path.getsize(p) < 1024:
            data = get(url); open(p, 'wb').write(data)
        total += os.path.getsize(p)
    gname = g['url'].split('/')[-1]; gp = os.path.join(base, gname)
    try:
        gj = json.load(open(gp, encoding='utf-8'))
        # scene bbox from POSITION accessors (local; not exact world transforms, just an indication)
        mins=[1e9]*3; maxs=[-1e9]*3; tris=0
        for m in gj.get('meshes', []):
            for pr in m.get('primitives', []):
                acc=gj['accessors'][pr['attributes']['POSITION']]
                if 'min' in acc and 'max' in acc:
                    for k in range(3): mins[k]=min(mins[k],acc['min'][k]); maxs[k]=max(maxs[k],acc['max'][k])
                if 'indices' in pr: tris += gj['accessors'][pr['indices']]['count']//3
        dims=[round(maxs[k]-mins[k],3) for k in range(3)]
        print(f'ok {asset} res={res} gltf_size={os.path.getsize(gp)//1024}KB files={len(files)} total={total//1024}KB gltf_tris={tris} approx_local_dims={dims}', flush=True)
        return {'asset':asset,'res':res,'dims':dims,'tris':tris,'files':files}
    except Exception as e:
        print('skip-inspect', asset, e, flush=True); return {'asset':asset,'error':str(e)}

if __name__ == '__main__':
    assets = sys.argv[1:] or ['GothicBed_01','GothicCabinet_01','GothicCommode_01','ClassicConsole_01','ClassicNightstand_01','Chandelier_01','Chandelier_02','Chandelier_03','vintage_grandfather_clock_01','mantel_clock_01','ornate_mirror_01','gothic_statue','marble_bust_01','brass_candleholders','wooden_bookshelf_worn','decorative_book_set_01','vintage_oil_lamp','wooden_candlestick']
    os.makedirs(OUT, exist_ok=True); report=[]
    for a in assets:
        try: report.append(fetch_model(a, '1k'))
        except Exception as e: print('FAIL', a, e, flush=True)
    json.dump(report, open(os.path.join(OUT, '_download_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('DONE', len(report))
