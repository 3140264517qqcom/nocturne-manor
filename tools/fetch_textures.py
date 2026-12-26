"""Download CC0 Poly Haven PBR textures (1k JPG) into game/assets/textures."""
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(r"D:\AI\NocturneManor")
OUT = ROOT / "game" / "assets" / "textures"
OUT.mkdir(parents=True, exist_ok=True)

ASSETS = {
    "parquet": "herringbone_parquet",
    "marble": "marble_01",
    "oldwood": "old_wood_floor",
    "darkwood": "dark_wood",
    "tablewood": "wood_table_worn",
    "wallpaper": "decrepit_wallpaper",
    "stone": "old_stone_wall",
    "brick": "medieval_red_brick",
    "cobble": "cobblestone_04",
    "slate": "roof_slates_02",
    "velvet": "velour_velvet",
    "plaster": "grey_plaster_02",
    "stonefloor": "slate_floor_02",
    "mossstone": "mossy_stone_wall",
    "brownbrick": "red_brick_03",
}
MAPS = {"Diffuse": "diff", "nor_gl": "nor", "Rough": "rough", "AO": "ao"}


def fetch(url: str, dest: Path):
    req = urllib.request.Request(url, headers={"User-Agent": "NocturneManorAssetFetcher/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        dest.write_bytes(r.read())
    return dest


def main():
    jobs = []
    for local, remote in ASSETS.items():
        api = f"https://api.polyhaven.com/files/{remote}"
        req = urllib.request.Request(api, headers={"User-Agent": "NocturneManorAssetFetcher/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.load(r)
        except Exception as e:
            print("FAILED metadata", remote, e)
            continue
        urls = []
        for map_name, suffix in MAPS.items():
            node = data.get(map_name, {})
            for res in ("1k", "2k"):
                if res in node and "jpg" in node[res]:
                    urls.append((suffix, node[res]["jpg"]["url"]))
                    break
        for suffix, url in urls:
            dest = OUT / f"{local}_{suffix}.jpg"
            jobs.append((url, dest, local, suffix))
    print(f"downloading {len(jobs)} maps ...")

    def work(job):
        url, dest, local, suffix = job
        try:
            fetch(url, dest)
            return f"ok {local}_{suffix} {dest.stat().st_size}"
        except Exception as e:
            return f"ERR {local}_{suffix} {e}"

    with ThreadPoolExecutor(max_workers=8) as ex:
        for line in ex.map(work, jobs):
            print(line)
    print("total bytes", sum(p.stat().st_size for p in OUT.glob("*.jpg")))


if __name__ == "__main__":
    main()
