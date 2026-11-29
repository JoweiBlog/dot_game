"""Copy selected source artwork into the Creator project; game rules are used directly."""
from pathlib import Path
from shutil import copyfile
from PIL import Image
from bake_road import bake_road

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

bake_road(repo, kit / "road/weave-charcoal.png", art / "road/office-route-woven.png")

# Keep the clean window header and glass sides outside the playable map.
with Image.open(repo / "art-source/office-v3/glass-clean.png") as frame:
    xs = (0, 60, frame.width - 60, frame.width)
    ys = (0, 97, frame.height - 53)
    for row, col in ((0, 0), (0, 1), (0, 2), (1, 0), (1, 2)):
        frame.crop((xs[col], ys[row], xs[col + 1], ys[row + 1])).save(
            art / f"glass-{row}-{col}.png"
        )
