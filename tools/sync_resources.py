"""Copy selected source artwork into the Creator project; game rules are used directly."""
from pathlib import Path
from shutil import copyfile
from PIL import Image, ImageDraw, ImageFilter
from bake_road import bake_road
from draw_progress_chaser import export_frames

repo = Path(__file__).resolve().parent.parent
art = repo / "assets/resources/office"

kit = repo / "art-source/office-kit"
stapler_frames = ("idle-open", "idle-dip", "fire-windup", "fire-release", "fire-recover")
projector_frames = ("idle-open", "idle-glow", "charge", "fire")
groups = {
    "carpet": ("weave-light-vertical", "weave-dark-horizontal"),
    "lighting": ("window-sunlight",),
    "props": ("entrance", "goal"),
    "weapons": ("wood-base",),
    "road": ("arrow-n", "arrow-e", "arrow-s", "arrow-w"),
    "hud": ("action-remove", "action-upgrade", "alarm", "coin", "speech-body", "speech-tail"),
    "enemies/office-worker": (
        "walk-01", "walk-02", "walk-03", "walk-04", "hit-01", "hit-light", "death-01", "death-02", "death-03",
    ),
    "enemies/blame-shifter": (
        "walk-01", "walk-02", "walk-03", "walk-04", "hit-01", "hit-light", "death-01", "death-02", "death-03",
        "blame-warning", "blame-point", "blame-fail", "blame-point-02", "pan",
    ),
    **{group: ("projectile-staple",) for group in ("weapons/stapler", "weapons/stapler/v2", "weapons/stapler/v3")},
    **{f"{group}/topdown": stapler_frames for group in ("weapons/stapler", "weapons/stapler/v2", "weapons/stapler/v3")},
    **{f"weapons/projector/v{level}/topdown": projector_frames for level in range(1, 4)},
    **{f"weapons/coffee-machine/v{level}/topdown": ("idle-open",) for level in range(1, 4)},
    **{f"weapons/shredder/v{level}/topdown": ("idle-open",) for level in range(1, 4)},
    **{f"weapons/message-storm/v{level}/topdown": ("idle-open",) for level in range(1, 4)},
    **{f"weapons/paperclip/v{level}/topdown": ("idle-open",) for level in range(1, 4)},
    **{f"weapons/stamp-cannon/v{level}/topdown": ("idle-open",) for level in range(1, 4)},
}
for group, names in groups.items():
    target = art / group
    target.mkdir(parents=True, exist_ok=True)
    for name in names:
        filename = f"{name}.png"
        copyfile(kit / group / filename, target / filename)

furniture = art / "furniture"
furniture.mkdir(parents=True, exist_ok=True)
for name in ("plant-single", "planter-short", "planter-long", "meeting-long", "meeting-round", "cabinet-short", "cabinet-long"):
    copyfile(kit / "props-v4" / f"{name}.png", furniture / f"{name}.png")
for name in ("desk-single", "desk-double"):
    copyfile(kit / "props-v5" / f"{name}.png", furniture / f"{name}.png")

hud = art / "hud"
for name, folder in (("logo", "ui"), ("impact", "sprites"), ("mover", "sprites")):
    copyfile(repo / "art-source" / folder / f"{name}.png", hud / f"{name}.png")

# Bake a matching frosted crop so the menu needs no platform-specific shader.
menu_source = repo / "art-source/ui/opening/game-menu.png"
copyfile(menu_source, hud / "menu-background.png")
with Image.open(menu_source) as image:
    backdrop = image.convert("RGB").resize((1120, 630), Image.Resampling.LANCZOS)
    crop = backdrop.filter(ImageFilter.GaussianBlur(9)).crop((358, 183, 762, 447))
    frost = Image.blend(crop, Image.new("RGB", crop.size, (13, 20, 35)), 0.66)
    opacity = Image.new("L", crop.size)
    ImageDraw.Draw(opacity).rounded_rectangle(
        (24, 24, crop.width - 25, crop.height - 25), radius=24, fill=255
    )
    frost.putalpha(opacity.filter(ImageFilter.GaussianBlur(8)))
    frost.save(hud / "menu-frost.png")

# Transparent radial scrim for the build wheel on both Cocos targets.
shade_size = 256
shade = Image.new("RGBA", (shade_size, shade_size), (12, 27, 28, 0))
shade_center = (shade_size - 1) / 2
shade.putdata([
    (12, 27, 28, round(208 * (1 - fade) ** 2 * (1 + 2 * fade)))
    for y in range(shade_size)
    for x in range(shade_size)
    for fade in [min(1, max(0, (((x - shade_center) ** 2 + (y - shade_center) ** 2) ** .5 / shade_center - .10) / .90))]
])
shade.save(hud / "build-wheel-shade.png")

bake_road(repo, kit / "road/weave-charcoal.png", art / "road/office-route-woven.png")

for level, filename in (("levelOne", "level-one-woven.png"), ("levelTwo", "level-two-woven.png"),
                        ("levelThree", "level-three-woven.png"), ("levelFour", "level-four-woven.png")):
    bake_road(repo, kit / "road/weave-charcoal.png", art / "road" / filename, level)

# Keep the clean window header and glass sides outside the playable map.
with Image.open(repo / "art-source/office-v3/glass-clean.png") as frame:
    xs = (0, 60, frame.width - 60, frame.width)
    ys = (0, 97, frame.height - 53)
    for row, col in ((0, 0), (0, 1), (0, 2), (1, 0), (1, 2)):
        frame.crop((xs[col], ys[row], xs[col + 1], ys[row + 1])).save(
            art / f"glass-{row}-{col}.png"
        )


# Runtime sprites are drawn at substantially smaller sizes than the art originals.
# Keep the source files intact and preserve the runtime PNG paths and UUIDs.
generated = [art / group / f"{name}.png" for group, names in groups.items() for name in names]
generated += list(furniture.glob("*.png"))
generated += [art / f"glass-{row}-{col}.png" for row, col in ((0, 0), (0, 1), (0, 2), (1, 0), (1, 2))]
generated += [hud / "menu-background.png", art / "road/office-route-woven.png"]
generated_paths = set(generated)
for path in sorted(art.rglob("*.png")):
    relative = path.relative_to(art)
    if relative.as_posix() == "hud/menu-background.png":
        max_size = 960, 540
    elif relative.parts[0] == "road" and path.stem == "office-route-woven":
        max_size = 1120, 540
    elif len(relative.parts) == 1:
        max_size = 1120, 256
    elif relative.parts[0] in {"weapons", "enemies", "furniture", "props"}:
        max_size = 192, 192
    else:
        continue
    with Image.open(path) as image:
        if path not in generated_paths and image.width <= max_size[0] and image.height <= max_size[1]:
            continue
        pixels = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
    pixels.thumbnail(max_size, Image.Resampling.LANCZOS)
    pixels.quantize(colors=192).save(path, optimize=True)

export_frames()
