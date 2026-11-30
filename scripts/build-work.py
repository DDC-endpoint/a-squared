"""Build /public/work/<slug>/ assets from the client's Behance downloads.

still.webp   2400x1004 (2.39:1) frame for the ribbon, timeline and transitions
NN.webp      gallery images, long edge 1600
preview.mp4  short muted clip (film projects, and LiveLight's site promo)
Writes src/data/work.json with the draft project list.
"""
import json, os, subprocess, sys
from PIL import Image, ImageOps

# Source files are NOT in the repo (client originals). Point SOURCE at a folder holding:
#   img/NN_<file>  the 70 Behance images, numbered in portfolio order (01..70)
#   video/*.mp4    the 9 source videos (yt_<id>.mp4, ccv_<id>.mp4)
# usage: python scripts/build-work.py <SOURCE>
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("ASQ_SOURCE", "")
if not SOURCE:
    sys.exit("usage: python scripts/build-work.py <SOURCE folder with img/ and video/>")
SP = os.path.join(SOURCE, "tmp")
os.makedirs(SP, exist_ok=True)
IMG = os.path.join(SOURCE, "img")
VID = os.path.join(SOURCE, "video")
OUT = os.path.join(ROOT, "public", "work")
DATA = os.path.join(ROOT, "src", "data", "work.json")
W, H = 2400, 1004
BG = (11, 11, 12)

files = {f[:2]: os.path.join(IMG, f) for f in os.listdir(IMG)}

def load(n):
    im = Image.open(files[f"{n:02d}"])
    im = ImageOps.exif_transpose(im).convert("RGB")
    return im

def cover(im, w, h, fy=0.5):
    r = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = int((im.height - h) * fy)
    return im.crop((x, y, x + w, y + h))

def triptych(ims, pad=56, gap=36):
    ph = H - pad * 2
    scaled = [i.resize((round(i.width * ph / i.height), ph), Image.LANCZOS) for i in ims]
    total = sum(s.width for s in scaled) + gap * (len(scaled) - 1)
    if total > W - pad * 2:  # too wide: shrink every panel to fit
        k = (W - pad * 2 - gap * (len(scaled) - 1)) / sum(s.width for s in scaled)
        scaled = [s.resize((round(s.width * k), round(s.height * k)), Image.LANCZOS) for s in scaled]
        total = sum(s.width for s in scaled) + gap * (len(scaled) - 1)
    c = Image.new("RGB", (W, H), BG)
    x = (W - total) // 2
    for s in scaled:
        c.paste(s, (x, (H - s.height) // 2))
        x += s.width + gap
    return c

def video_frame(src, t, crop=None):
    vf = (f"{crop}," if crop else "") + f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
    tmp = os.path.join(SP, "frame.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", src, "-frames:v", "1", "-vf", vf, tmp], check=True)
    return Image.open(tmp).convert("RGB")

def preview(src, t, d, dst, crop=None):
    vf = (f"{crop}," if crop else "") + "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,format=yuv420p"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-t", str(d), "-i", src, "-vf", vf, "-an",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-movflags", "+faststart", dst], check=True)

def save(im, path, q=80):
    im.save(path, "WEBP", quality=q, method=6)

def video_gallery(src, times, crop, d):
    out = []
    vf = (f"{crop}," if crop else "") + "scale=1600:900:force_original_aspect_ratio=increase,crop=1600:900"
    for i, t in enumerate(times, 1):
        tmp = os.path.join(SP, "vframe.png")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", src, "-frames:v", "1", "-vf", vf, tmp], check=True)
        im = Image.open(tmp).convert("RGB")
        save(im, os.path.join(d, f"{i:02d}.webp"), 78)
        out.append({"src": f"/work/{os.path.basename(d)}/{i:02d}.webp", "w": im.width, "h": im.height})
    return out

def gallery(nums, d):
    out = []
    for i, n in enumerate(nums, 1):
        im = load(n)
        im.thumbnail((1600, 1600), Image.LANCZOS)
        p = os.path.join(d, f"{i:02d}.webp")
        save(im, p, 78)
        out.append({"src": f"/work/{os.path.basename(d)}/{i:02d}.webp", "w": im.width, "h": im.height})
    return out

V = lambda f: os.path.join(VID, f)
M4YB_CROP = "crop=996:436:142:62"
QN_CROP = "crop=1920:864:0:108"

# name, client, craft, year, still recipe, gallery image numbers, preview, featured
P = [
    dict(slug="waves", frames=(V("yt_FHdklKdRVOs.mp4"), [7.0, 30.5, 15.8, 67.0, 126.5, 131.6], None), name="Waves", client="Train with Seya", craft="Film", year=2026,
         still=("video", V("yt_FHdklKdRVOs.mp4"), 15.6, None), gallery=[],
         preview=(V("yt_FHdklKdRVOs.mp4"), 6.3, 2.6, None), featured=True,
         alt="A lone figure walking across a mirror-flat salt plain at sunset"),
    dict(slug="district-council", frames=(V("yt_L9abC0Gj7qE.mp4"), [81.0, 96.0, 224.0, 248.5, 329.0, 385.0], None), name="The District Council", client="Interact District 3220", craft="Film", year=2022,
         still=("video", V("yt_L9abC0Gj7qE.mp4"), 81.0, None), gallery=[],
         preview=(V("yt_L9abC0Gj7qE.mp4"), 80.5, 3.0, None), featured=True,
         alt="A young man in a suit raising a camera on a sunlit terrace"),
    dict(slug="fly-blue", frames=(V("ccv_Qn3i5kR7wPg.mp4"), [6.0, 25.5, 20.5, 30.5, 45.5, 60.5], QN_CROP), name="Fly Blue Town Hall", client="Hilton", craft="Film", year=2021,
         still=("video", V("ccv_Qn3i5kR7wPg.mp4"), 6.0, QN_CROP), gallery=[],
         preview=(V("ccv_Qn3i5kR7wPg.mp4"), 5.0, 5.0, QN_CROP),
         alt="A ballroom washed in blue light, the audience facing a stage screen"),
    dict(slug="interflash", frames=(V("yt_R4_BT8MCbwE.mp4"), [3.0, 79.0, 92.0, 105.0, 118.0, 131.0], "crop=1664:936:1088:0"), name="Interflash '25", client="Interact District 3220", craft="Film", year=2025,
         still=("video", V("yt_R4_BT8MCbwE.mp4"), 54.0, "crop=2238:936:801:0"), gallery=[],
         preview=(V("yt_R4_BT8MCbwE.mp4"), 50.0, 5.0, "crop=1664:936:1088:0"),
         alt="Violet stage graphics for an LED wall"),
    dict(slug="visual-trail", frames=(V("ccv_M4YB-LCTXPt.mp4"), [20.0, 40.0, 105.5, 132.5, 158.5, 190.0], M4YB_CROP), name="Visual Trail", client="Media Crew", craft="Film", year=2022,
         still=("video", V("ccv_M4YB-LCTXPt.mp4"), 159.0, M4YB_CROP), gallery=[],
         preview=(V("ccv_M4YB-LCTXPt.mp4"), 131.5, 5.0, M4YB_CROP),
         alt="A crowd dancing at a beach party under coloured lights"),

    dict(slug="weddings", name="Weddings", client="Private commissions", craft="Photography", year=2024,
         still=("tri", [24, 25]), gallery=[24, 25, 23, 26], featured=True,
         alt="A bride and groom in garlands, a ceremony detail and a black and white family moment"),
    dict(slug="portraits", name="Portraits", client="Private commissions", craft="Photography", year=2025,
         still=("tri", [28, 27, 30]), gallery=[28, 27, 30, 29, 31, 32, 15], featured=True,
         alt="Three portraits: a woman in warm window light, a man in a white shirt, a woman in black and white"),
    dict(slug="little-ones", name="Little Ones", client="Private commissions", craft="Photography", year=2024,
         still=("tri", [17, 9, 20]), gallery=[17, 9, 20, 21, 22],
         alt="Toddlers at their first birthday shoots"),
    dict(slug="places", name="Places", client="Personal work", craft="Photography", year=2022,
         still=("crop", 14, 0.55), gallery=[14, 8, 4, 16, 10],
         alt="A clock tower silhouetted against an orange sunset"),
    dict(slug="on-the-ground", name="On the Ground", client="Events and matches", craft="Photography", year=2022,
         still=("crop", 2, 0.4), gallery=[2, 3, 5, 12, 13, 18, 19, 6, 7],
         alt="A cricket fan waving the Sri Lankan flag against a sunset sky"),

    dict(slug="waves-key-art", name="Waves Key Art", client="Train with Seya", craft="Design", year=2026,
         still=("tri", [33, 35, 36]), gallery=[33, 34, 35, 36],
         alt="Three dark posters for the dance show Waves: Echoes We Hold"),
    dict(slug="tantalize", name="Tantalize 2022", client="APIIT", craft="Design", year=2022,
         still=("tri", [54, 55, 58]), gallery=[51, 52, 54, 55, 56, 57, 58, 59, 60, 53], featured=True,
         alt="Stage-lit campaign posters for the Tantalize 2022 show"),
    dict(slug="livelight", name="LiveLight 2022", client="Interact District 3220", craft="Design", year=2022,
         still=("tri", [61, 63, 65]), gallery=[61, 62, 63, 64, 65, 66, 67],
         preview=(V("yt_eluPyZbFOys.mp4"), 3.0, 6.0, None),
         alt="Violet campaign posters for the LiveLight 2022 talent show"),
    dict(slug="mintpay", name="Mintpay", client="Mintpay", craft="Design", year=2026,
         still=("tri", [48, 39, 40]), gallery=[48, 39, 40, 37, 38, 49, 50], featured=True,
         alt="Mintpay campaign ads: Black Friday, a fashion partner and a flight partner"),
    dict(slug="battle-of-the-saints", name="Battle of the Saints", client="St. Joseph's College", craft="Design", year=2022,
         still=("tri", [68, 46, 47]), gallery=[68, 69, 70, 44, 45, 46, 47],
         alt="Big-match posters, a vehicle parade badge and a jersey launch"),
    dict(slug="overdoxe", name="Overdoxe Live", client="Overdoxe", craft="Design", year=2026,
         still=("tri", [41, 42, 43]), gallery=[41, 42, 43],
         alt="Gig posters for the band Overdoxe"),
]

data = []
for p in P:
    d = os.path.join(OUT, p["slug"])
    os.makedirs(d, exist_ok=True)
    kind = p["still"][0]
    if kind == "video":
        _, src, t, crop = p["still"]
        im = video_frame(src, t, crop)
    elif kind == "tri":
        im = triptych([load(n) for n in p["still"][1]])
    else:
        _, n, fy = p["still"]
        im = cover(load(n), W, H, fy)
    save(im, os.path.join(d, "still.webp"))
    g = gallery(p["gallery"], d) if p["gallery"] else []
    if p.get("frames"):
        g = video_gallery(*p["frames"], d)
    prev = None
    if p.get("preview"):
        src, t, dur, crop = p["preview"]
        preview(src, t, dur, os.path.join(d, "preview.mp4"), crop)
        prev = f"/work/{p['slug']}/preview.mp4"
    FILMS = {"waves": "FHdklKdRVOs", "district-council": "L9abC0Gj7qE", "interflash": "R4_BT8MCbwE", "livelight": "eluPyZbFOys"}
    data.append({k: p[k] for k in ("slug", "name", "client", "craft", "year", "alt")} | {"film": FILMS.get(p["slug"])} |
                {"still": f"/work/{p['slug']}/still.webp", "preview": prev, "gallery": g, "featured": bool(p.get("featured"))})
    print("ok", p["slug"], len(g), "preview" if prev else "")

with open(DATA, "w", encoding="utf-8") as fh:
    json.dump(data, fh, indent=1, ensure_ascii=False)
print("wrote", DATA)
