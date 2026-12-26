"""AI 美术生成：通过 images.weserv.nl 转发 Pollinations 生成，随后裁切水印并调整至目标尺寸。
全部输出保存在 game/assets/images/ 下。该脚本可重入：已存在的图片会跳过。
"""
import os, sys, time, io, random, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = r"D:\AI\NocturneManor"
OUT = os.path.join(ROOT, "game", "assets", "images")
RAW = os.path.join(ROOT, "downloads", "art_raw")
os.makedirs(OUT, exist_ok=True)
os.makedirs(RAW, exist_ok=True)

STYLE = "cinematic, hyperrealistic, highly detailed, 1790s France, gothic mystery, chiaroscuro lighting, film still, muted desaturated colors, subtle film grain"


def J(path, w, h, prompt, fit="cover"):
    return {"path": path, "w": w, "h": h, "prompt": prompt, "fit": fit}


JOBS = [
    # ── 标题背景 ──
    J("art/title.jpg", 1920, 1080,
      "vast gothic French chateau on a stormy night, full blood moon behind torn clouds, rain, crows flying, mist over dead gardens, warm amber candlelight in tall windows, a tiny carriage lantern on the path, epic dark romantic horror, " + STYLE),
    J("art/title_wide.jpg", 1600, 1000,
      "black iron gates of an ancient gothic French manor at midnight, lightning, rain, long wet path reflecting amber lantern light, gnarled dead trees, ominous romantic horror, " + STYLE),
    # ── 四名主角肖像 ──
    J("portraits/eleonore.jpg", 832, 1216,
      "vintage cinematic portrait of a 29 year old French woman doctor in 1792, chestnut brown hair loosely pinned back with loose strands, intelligent tired hazel eyes, pale olive skin, wearing a dark teal wool dress with cream bodice and a deep burgundy handwoven shawl, small antique medical bag strap on shoulder, holding a candle, dark candlelit manor library background, sorrowful determined expression, painterly realism, " + STYLE),
    J("portraits/julien.jpg", 832, 1216,
      "vintage cinematic portrait of a 34 year old French aristocratic cavalry captain in 1792, sharp jaw, dark hair tied in a queue, old navy blue military coat with tarnished gold epaulettes and brass buttons, crimson sash, white waistcoat, black tricorn hat under one arm, antique sword at hip, dark stormy manor hall, guarded guilty expression, hyperrealistic, " + STYLE),
    J("portraits/seraphine.jpg", 832, 1216,
      "vintage cinematic portrait of a 27 year old famous Paris opera singer in 1792, dark wavy hair with a deep crimson flower, intense dark eyes, red lips, wearing a burgundy velvet opera gown with black lace bodice and a midnight blue velvet cloak, long black gloves, holding a closed black and gold fan, dark theatre backstage with a single candle, enigmatic seductive sorrow, " + STYLE),
    J("portraits/isaac.jpg", 832, 1216,
      "vintage cinematic portrait of a 38 year old French clockmaker in 1792, greying hair under a dark flat cap, round brass spectacles, short grey stubble, lined clever face, rolled-up cream linen sleeves, charcoal waistcoat, worn brown leather apron, leather tool belt with tiny brass tools, holding an open antique silver pocket watch, dusty workshop with clocks and gears, candlelight, guarded ironic expression, " + STYLE),
    # ── NPC ──
    J("portraits/mathilde.jpg", 768, 1024,
      "vintage cinematic portrait of a severe 52 year old French housekeeper, silver grey hair in a tight bun, gaunt pale face, black high-collared mourning dress with white lace collar, grey wool shawl, silver chatelaine keys at waist, cold grief-stricken eyes, dark gothic manor salon with a single candelabra and old family portrait, " + STYLE),
    J("portraits/auguste.jpg", 768, 1024,
      "vintage cinematic portrait of a 48 year old French parish priest, grey hair, white temples, thin gaunt face, black cassock with white clerical collar, worn wooden cross on a chain, holding an old leather Bible, warm candlelight in a dark old stone church with stained glass behind, kind weary guilty eyes, " + STYLE),
    J("portraits/faucher.jpg", 768, 1024,
      "vintage cinematic portrait of a 60 year old French country doctor and coroner, thinning grey hair, round brass spectacles, lined face with grey stubble, dark brown frock coat, mustard waistcoat, cream cravat, old black leather medical bag, cold stone morgue with candles and old apothecary bottles behind, nervous guilty expression, " + STYLE),
    J("portraits/rose.jpg", 768, 1024,
      "vintage cinematic portrait of a 17 year old French kitchen maid in 1792, auburn hair braided and tucked under a white linen mob cap, pale freckled face, frightened tired eyes, muted blue-grey homespun dress with white apron, holding a candle, dark old manor kitchen with copper pots, hearth embers behind, " + STYLE),
    J("portraits/pierre.jpg", 768, 1024,
      "vintage cinematic portrait of a 12 year old French bell-ringer's grandson in 1792, thin pale freckled face, messy brown hair under a patched dark felt cap, ragged brown vest over linen shirt with suspenders, holding a piece of white chalk, dark stone crypt with a small candle, brave frightened eyes, " + STYLE),
    J("portraits/camille.jpg", 768, 1024,
      "vintage cinematic portrait of a 20 year old French noblewoman, long loose dark brown hair, porcelain pale skin, gentle melancholic eyes, flowing ivory linen nightgown with a pale blue silk ribbon, a glass bell jar or blurred candles behind her, ethereal ghostly lighting, damp gothic crypt, she looks both alive and gone, " + STYLE),
    J("portraits/mercier.jpg", 768, 1024,
      "vintage cinematic portrait of a 50 year old French magistrate and secret society envoy, dark bicorne hat, dark official cloak with gold clasps, charcoal coat, crimson sash, an iron key brooch on his chest, cold calculating polite smile, rain-soaked cobblestone town square at night behind him, lantern light, " + STYLE),
    J("portraits/violette.jpg", 768, 1024,
      "vintage cinematic portrait of a 36 year old French woman smuggler called the widow, dark hair pinned up, a thin scar across her cheek, black high-collared dress with a crimson shawl, black leather gloves, an antique dagger and a small red paper lantern at her waist, smirking dangerous eyes, dark canal barge cabin with crates and lantern light, " + STYLE),
    # ── 画廊五幅 ──
    J("art/gallery_celeste.jpg", 640, 896,
      "18th century oil painting portrait of an aristocratic French opera singer woman from 1760s, powdered hair, feather headdress, lavender silk gown, holding a sheet of music, dark classical background, aged oil canvas texture, cracked varnish, museum masterpiece"),
    J("art/gallery_isabelle.jpg", 640, 896,
      "18th century oil painting portrait of a beautiful gentle French noblewoman from 1770s, soft brown hair powdered, ivory blue silk dress, blue ribbon at her throat, holding a single white rose, dark brown drapes background, aged oil canvas, crackle varnish, museum masterpiece"),
    J("art/gallery_henri.jpg", 640, 896,
      "18th century oil painting portrait of an old stern French count from 1770s, powdered white wig, dark velvet coat with gold embroidery, ornate watch chain, one hand on a bronze bell, dark manor library background, aged oil canvas, crackle varnish, museum masterpiece"),
    J("art/gallery_annette.jpg", 640, 896,
      "18th century oil painting portrait of a kind young French nurse in a simple white linen cap and grey dress, gentle smile, holding a small brass pocket watch, soft candlelight, dark plain background, aged oil canvas, crackle varnish, museum masterpiece"),
    J("art/gallery_adrien.jpg", 640, 896,
      "18th century oil painting portrait of a handsome haunted French count and physician in his forties, dark curled wig tied back, black velvet coat with gold buttons, white cravat, holding a small silver tuning fork, dark study with old books and an alchemical glass behind him, aged oil canvas, crackle varnish, museum masterpiece"),
    # ── 八种结局 ──
    J("endings/dawn.jpg", 1600, 900,
      "sunrise breaking over a ruined gothic French manor, golden light streaming through charred bell tower beams, crows scattering into pink clouds, cracked bronze bell on the ground with wild roses growing through it, wet cobblestones, two distant female silhouettes walking away toward the light, hopeful bittersweet cinematic finale, " + STYLE),
    J("endings/ashes.jpg", 1600, 900,
      "a shattered colossal bronze bell lying in the ashes of a burnt gothic chapel, small white candles still burning among fragments, lone woman in dark shawl kneeling, cold grey dawn light through broken stained glass, floating ash, mournful quiet cinematic scene, " + STYLE),
    J("endings/red_dawn.jpg", 1600, 900,
      "a gothic French manor burning fiercely at night while a line of poor villagers and a woman carrying a child escape down a secret stone path with red lanterns, flames reflecting in the canal, hopeful dawn glow on the horizon, dramatic cinematic painting, " + STYLE),
    J("endings/red_night.jpg", 1600, 900,
      "a gothic French manor engulfed in crimson flames at night, bell tower collapsing in sparks, silhouettes of a woman and child trapped behind a glowing stained glass window, dark red lotus flowers of smoke in the sky, tragic operatic cinematic scene, " + STYLE),
    J("endings/iron.jpg", 1600, 900,
      "a sealed black iron carriage escorted by soldiers in 1790s uniforms carrying a glowing lead box with a golden key emblem, rain-soaked cobblestone street at night, gothic cathedral silhouettes, cold blue and gold cinematic scene, ominous order and control, " + STYLE),
    J("endings/crimson.jpg", 1600, 900,
      "a beautiful pale woman in a white nineteenth century nightgown standing barefoot in a ruined candlelit crypt, wet dark hair, empty glowing eyes, an unnatural serene smile, shattered glass chamber behind her, thousands of red candles, crimson mist, terrifying gothic horror cinematic, " + STYLE),
    J("endings/longnight.jpg", 1600, 900,
      "a faceless hooded spectre in tattered black robes with a cracked porcelain mask standing over fallen candles in a vast underground crypt, extinguished candelabra, huge bronze bell looming in darkness, single red ember glow, hopeless terrifying gothic horror cinematic, " + STYLE),
    J("endings/fog.jpg", 1600, 900,
      "a lone black carriage seen from behind disappearing into thick silver morning fog on a rain-soaked cobblestone road, dark gothic manor silhouette far behind, bare trees, puddles reflecting pale sky, muted melancholic cinematic, " + STYLE),
    # ── 突脸恐怖素材 ──
    J("scares/nurse.jpg", 1024, 1024,
      "extreme close-up jump scare face of a faceless ghost nun, cracked white porcelain skin, hollow black eye sockets dripping dark red wax, mouth stretched too wide, black veil and wimple, candles behind, horror movie still, hyperrealistic, terrifying, " + STYLE),
    J("scares/camille.jpg", 1024, 1024,
      "extreme close-up jump scare face of a pale ghostly young woman, long wet black hair, black hollow eyes leaking dark tears, mouth open in a silent scream, cracked porcelain skin, dark crypt background with one flickering candle, hyperrealistic horror film still, " + STYLE),
    J("scares/warden.jpg", 1024, 1024,
      "extreme close-up of a hooded spectre with a cracked blank white porcelain mask instead of a face, glowing red cracks, tattered black hood, skeletal clawed fingers reaching toward camera, melting candle wax, pitch black background, hyperrealistic horror film still, terrifying, " + STYLE),
    J("scares/mirror.jpg", 1024, 1024,
      "terrifying ghost woman pressed against the inside of a cracked antique oval mirror, distorted screaming reflection, pale face, dark hollow eyes, blood-red lips, pieces of broken glass, dark bedroom candlelight, hyperrealistic horror film still, " + STYLE),
    J("scares/ghost_girl.jpg", 1024, 1024,
      "pale ghost girl in white nightgown standing in the corner of a dark candlelit bedroom, face hidden by wet black hair, holding a small silver music box, aged gothic horror photograph, subtle and deeply unsettling, " + STYLE),
    # ── 章节 / 界面插画 ──
    J("art/chapter_cellar.jpg", 1600, 900,
      "vast underground wine cellar of a gothic manor, endless rows of oak barrels, flickering candle sconces, bronze pipes pulsing along stone walls, wet cobblestone floor, arched doorway with silver chains, cinematic wide shot, " + STYLE),
    J("art/chapter_crypt.jpg", 1280, 800,
      "underground gothic ritual crypt, giant bronze bell hanging from chains above a glowing glass reliquary, young woman floating in blue fluid, hundreds of candles, circular occult sigil on stone floor, hooded shadow approaching from the dark, terrifying cinematic wide shot, " + STYLE),
    J("art/paper_bg.jpg", 1200, 800,
      "old blank aged parchment paper texture from 1792, stained, folded, dark ink stains in corners, high resolution, no text, warm candlelight, top down scan"),
]


def fetch(raw_path, w, h, prompt, fit="cover"):
    encoded = urllib.parse.quote(prompt, safe="")
    # wsrv 会缓存上游的偶发 404；每次请求附带随机参数以绕开错误缓存
    nonce = f"{int(time.time() * 1000)}{random.randint(100, 999)}"
    url = f"https://wsrv.nl/?url=image.pollinations.ai/prompt/{encoded}&w={w}&h={h}&fit={fit}&output=jpg&v={nonce}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 NocturneManor/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r:
        data = r.read()
    if len(data) < 6000:
        raise RuntimeError(f"image too small {len(data)} bytes")
    with open(raw_path, "wb") as f:
        f.write(data)


def process(job):
    out_path = os.path.join(OUT, job["path"])
    raw_path = os.path.join(RAW, job["path"].replace("/", "_"))
    if os.path.exists(out_path) and os.path.getsize(out_path) > 12000:
        return f"skip {job['path']}"
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    w, h = job["w"], job["h"]
    # request a little extra vertical to crop the watermark
    req_w = min(w, 1536)
    req_h = min(int(req_w * h / w * 1.14), 1920)
    # wsrv has a max dimensions limit; cap
    if req_w > 1920:
        req_h = int(req_h * 1920 / req_w)
        req_w = 1920
    last = None
    for attempt in range(3):
        try:
            fetch(raw_path, req_w, req_h, job["prompt"], "cover")
            im = Image.open(raw_path).convert("RGB")
            iw, ih = im.size
            # cut off bottom watermark area (~5.5%)
            cut = int(ih * 0.06)
            im = im.crop((0, 0, iw, ih - cut))
            # center-crop to target aspect ratio, then resize
            target_ratio = w / h
            cur = im.width / im.height
            if cur > target_ratio:
                nw = int(im.height * target_ratio)
                x0 = (im.width - nw) // 2
                im = im.crop((x0, 0, x0 + nw, im.height))
            else:
                nh = int(im.width / target_ratio)
                y0 = max(0, int((im.height - nh) * 0.42))
                im = im.crop((0, y0, im.width, y0 + nh))
            im = im.resize((w, h), Image.LANCZOS)
            # gentle grade: contrast + sharpness
            im = ImageEnhance.Contrast(im).enhance(1.04)
            im = ImageEnhance.Sharpness(im).enhance(1.08)
            im.save(out_path, "JPEG", quality=90, optimize=True)
            return f"ok {job['path']} {w}x{h} {os.path.getsize(out_path)//1024}KB"
        except Exception as e:
            last = e
            time.sleep(3 + attempt * 4)
    return f"FAIL {job['path']} :: {last}"


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    jobs = [j for j in JOBS if not only or j["path"].startswith(only)]
    print(f"generating {len(jobs)} images ...", flush=True)
    with ThreadPoolExecutor(max_workers=2) as ex:
        futs = {ex.submit(process, j): j for j in jobs}
        for fut in as_completed(futs):
            print(fut.result(), flush=True)
    print("ART DONE", flush=True)


if __name__ == "__main__":
    main()
