"""重试未被生成的 AI 美术：缩短提示词，单线程，逐张生成。"""
import sys, os, time, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate_art as G

S = "cinematic, hyperrealistic, 1790s France, gothic mystery, chiaroscuro, film still"
JOBS = [
    ("art/title_wide.jpg", 1600, 1000, "ancient black iron gates of a gothic French manor at midnight, lightning, rain, long wet path, amber lantern light, dead trees, cinematic, hyperrealistic, gothic mystery, film still"),
    ("portraits/eleonore.jpg", 832, 1216, "portrait of a 29 year old French woman doctor in 1792, chestnut hair, dark teal dress, cream bodice, burgundy shawl, leather medical bag, candlelit library, tired determined eyes, sorrowful, oil painting, " + S),
    ("portraits/seraphine.jpg", 832, 1216, "portrait of a 27 year old Paris opera singer in 1792, dark wavy hair, crimson flower, burgundy velvet opera gown, black lace, midnight blue cloak, black gloves, holding a fan, dark backstage, enigmatic, " + S),
    ("portraits/isaac.jpg", 832, 1216, "portrait of a 38 year old French clockmaker in 1792, grey hair, dark flat cap, round brass spectacles, grey stubble, rolled cream sleeves, charcoal waistcoat, brown leather apron, brass tools, holding silver pocket watch, dusty clock workshop, " + S),
    ("portraits/faucher.jpg", 768, 1024, "portrait of a 60 year old French country doctor and coroner, thinning grey hair, round brass spectacles, lined guilty face, grey stubble, dark brown frock coat, mustard waistcoat, black medical bag, cold stone morgue and candles, oil painting, " + S),
    ("portraits/auguste.jpg", 768, 1024, "portrait of a 48 year old French parish priest, grey hair, gaunt kind weary face, black cassock with white clerical collar, worn wooden cross, holding an old leather Bible, candlelit stone church with stained glass, " + S),
    ("portraits/pierre.jpg", 768, 1024, "portrait of a 12 year old thin French bell-ringer's grandson in 1792, messy brown hair, patched dark felt cap, ragged brown vest, linen shirt with suspenders, holding white chalk, dark candlelit stone crypt, brave frightened eyes, " + S),
    ("portraits/rose.jpg", 768, 1024, "portrait of a 17 year old French kitchen maid in 1792, auburn braided hair under white linen mob cap, pale freckled tired frightened face, blue-grey dress, white apron, holding a candle, dark old manor kitchen, copper pots, " + S),
    ("portraits/mercier.jpg", 768, 1024, "portrait of a 50 year old French magistrate, dark bicorne hat, black official cloak, gold clasp, charcoal coat, crimson sash, iron key brooch, cold polite smile, rainy cobblestone square at night, lantern light, oil painting, " + S),
    ("art/gallery_celeste.jpg", 640, 896, "18th century oil painting portrait of an aristocratic French opera singer woman, 1760s, powdered hair, feather headdress, lavender silk gown, holding sheet music, dark classical background, aged oil canvas, cracked varnish, museum masterpiece"),
    ("art/gallery_isabelle.jpg", 640, 896, "18th century oil painting portrait of a gentle French noblewoman, 1770s, soft powdered brown hair, ivory blue silk dress, blue ribbon, holding a white rose, dark drapes, aged oil canvas, cracked varnish, museum masterpiece"),
    ("art/gallery_henri.jpg", 640, 896, "18th century oil painting portrait of a stern old French count, 1770s, powdered white wig, dark velvet coat with gold embroidery, ornate watch chain, a bronze bell beside him, dark library, aged oil canvas, cracked varnish, museum masterpiece"),
    ("art/gallery_annette.jpg", 640, 896, "18th century oil painting portrait of a kind young French nurse, white linen cap, plain grey dress, gentle smile, holding small brass pocket watch, soft candlelight, dark plain background, aged oil canvas, cracked varnish, museum masterpiece"),
    ("endings/red_dawn.jpg", 1600, 900, "a gothic French manor burning at night, poor villagers escaping down a stone path with red lanterns, a woman carrying a child, flames reflecting in canal, hopeful dawn glow on horizon, dramatic cinematic painting, " + S),
    ("endings/ashes.jpg", 1600, 900, "shattered colossal bronze bell in the ashes of a burnt gothic chapel, small white candles burning among fragments, lone woman in dark shawl kneeling, cold grey dawn through broken stained glass, floating ash, mournful, " + S),
    ("endings/red_night.jpg", 1600, 900, "gothic French manor engulfed in crimson flames at night, bell tower collapsing in sparks, trapped silhouettes behind a glowing stained glass window, red lotus smoke in sky, tragic operatic, " + S),
    ("endings/iron.jpg", 1600, 900, "sealed black iron carriage escorted by soldiers in 1790s uniforms carrying a glowing lead box with golden key emblem, rainy cobblestone street at night, gothic cathedral silhouettes, cold blue and gold, ominous, " + S),
    ("endings/crimson.jpg", 1600, 900, "pale woman in a white nightgown standing barefoot in a ruined candlelit crypt, wet dark hair, empty glowing eyes, unnatural serene smile, shattered glass chamber, thousands of red candles, crimson mist, terrifying gothic horror, " + S),
    ("endings/longnight.jpg", 1600, 900, "faceless hooded spectre in tattered black robes and cracked porcelain mask standing over fallen candles in an underground crypt, extinguished candelabra, giant bronze bell in darkness, single red ember glow, gothic horror, " + S),
    ("endings/fog.jpg", 1600, 900, "lone black carriage seen from behind disappearing into thick silver morning fog on a rain-soaked cobblestone road, dark gothic manor silhouette far behind, bare trees, puddles, muted melancholic, " + S),
    ("scares/nurse.jpg", 1024, 1024, "extreme close-up jump scare face of a ghost nun, cracked white porcelain skin, hollow black eye sockets, mouth stretched too wide, black veil, candlelit horror, hyperrealistic, terrifying, film still"),
    ("scares/mirror.jpg", 1024, 1024, "terrifying ghost woman pressed against the inside of a cracked antique oval mirror, distorted screaming reflection, pale face, hollow eyes, broken glass, dark bedroom candlelight, hyperrealistic horror film still"),
    ("scares/ghost_girl.jpg", 1024, 1024, "pale ghost girl in white nightgown standing in the corner of a dark candlelit bedroom, face hidden by wet black hair, holding a silver music box, aged gothic horror photograph, deeply unsettling, " + S),
    ("art/chapter_cellar.jpg", 1600, 900, "vast underground wine cellar of a gothic manor, endless rows of oak barrels, candle sconces, bronze pipes on stone walls, wet floor, arched doorway with silver chains, cinematic wide shot, " + S),
    ("art/chapter_crypt.jpg", 1280, 800, "gothic ritual crypt, giant bronze bell hanging above a glowing glass reliquary with a floating woman, hundreds of candles, circular sigil on stone floor, hooded shadow approaching, terrifying wide shot, " + S),
]


def main():
    for path, w, h, prompt in JOBS:
        out_path = os.path.join(G.OUT, path)
        if os.path.exists(out_path) and os.path.getsize(out_path) > 12000:
            print("skip", path, flush=True); continue
        job = {"path": path, "w": w, "h": h, "prompt": prompt}
        res = "FAIL"
        for attempt in range(4):
            res = G.process(job)
            print(f"try {attempt+1} {res}", flush=True)
            if res.startswith("ok"): break
            time.sleep(6 + attempt * 6)
        time.sleep(2.5)
    print("ART RETRY DONE", flush=True)


if __name__ == "__main__":
    main()
