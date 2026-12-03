"""Slice the approved progress chaser art into anchored runtime frames."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "art-source/office-kit/enemies/progress-chaser/approved-style-poses.png"
SPRINT_SOURCE = SOURCE.with_name("sprint-cycle.png")
DEST = ROOT / "assets/resources/office/enemies/progress-chaser"
ROWS = (
    ("walk-01", "walk-02", "walk-03", "walk-04"),
    (None, None, "brake", "review"),
    ("review-turn", "ready", "hit-01", "death-03"),
)


def save_pose(pose, name, scale, baseline=117):
    bounds = pose.getchannel("A").point(lambda alpha: 255 if alpha >= 100 else 0).getbbox()
    if not bounds:
        raise ValueError(f"Missing art for {name}")
    clipped = pose.crop(bounds)
    fitted = clipped.resize(tuple(round(dimension * scale) for dimension in clipped.size),
                            Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (128, 128))
    canvas.alpha_composite(fitted, ((128 - fitted.width) // 2, baseline - fitted.height))
    canvas.quantize(colors=192, method=Image.Quantize.FASTOCTREE).save(
        DEST / f"{name}.png", optimize=True)


def export_frames():
    DEST.mkdir(exist_ok=True)
    with Image.open(SOURCE) as opened:
        sheet = opened.convert("RGBA")
    if sheet.size != (1448, 1086):
        raise ValueError(f"Unexpected progress chaser sheet dimensions: {sheet.size}")
    for row, names in enumerate(ROWS):
        # The fallen pose extends three pixels across the nominal column divider.
        columns = (0, 362, 724, 1083 if row == 2 else 1086, 1448)
        for col, name in enumerate(names):
            if name:
                pose = sheet.crop((columns[col], row * 362, columns[col + 1], (row + 1) * 362))
                save_pose(pose, name, 104 / 336)

    with Image.open(SPRINT_SOURCE) as opened:
        sprint = opened.convert("RGBA")
    if sprint.size != (1254, 1254):
        raise ValueError(f"Unexpected sprint sheet dimensions: {sprint.size}")
    # Remove the faint residual matte while retaining antialiased character edges.
    sprint.putalpha(sprint.getchannel("A").point(lambda alpha: min(255, max(0, round((alpha - 70) * 255 / 175)))))
    for index, baseline in enumerate((115, 117, 115, 113)):
        x, y = index % 2 * 627, index // 2 * 627
        save_pose(sprint.crop((x, y, x + 627, y + 627)), f"sprint-{index + 1:02}", 104 / 500, baseline)


if __name__ == "__main__":
    export_frames()
