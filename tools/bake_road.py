"""Bake the map's continuous textile corridor and its rough stitched border."""
import json
import math
import random
from pathlib import Path
from subprocess import check_output

from PIL import Image, ImageDraw, ImageOps


def bake_road(repo: Path, texture: Path, output: Path):
    cols, rows, paths = json.loads(check_output(
        ["node", "--input-type=module", "-e",
         "import { cols, rows, paths } from './assets/scripts/config/level-one.js';"
         "console.log(JSON.stringify([cols, rows, paths]));"],
        cwd=repo, text=True,
    ))
    scale = 2
    cell = 48
    size = (cols * cell * scale, rows * cell * scale)

    def polyline(path):
        points = [((x + .5) * cell, (y + .5) * cell) for x, y in path]
        yield points[0]
        for before, corner, after in zip(points, points[1:], points[2:]):
            enter = tuple(c + 17 * math.copysign(1, a - c) if a != c else c for a, c in zip(before, corner))
            leave = tuple(c + 17 * math.copysign(1, b - c) if b != c else c for b, c in zip(after, corner))
            for i in range(17):
                t = i / 16
                yield tuple((1 - t) ** 2 * a + 2 * (1 - t) * t * c + t ** 2 * b
                            for a, c, b in zip(enter, corner, leave))
        yield points[-1]

    masks = [Image.new("L", size) for _ in range(3)]
    painters = [ImageDraw.Draw(mask) for mask in masks]
    for path in paths:
        points = list(polyline(path))
        for (x, y), (end_x, end_y) in zip(points, points[1:]):
            steps = max(1, math.ceil(math.hypot(end_x - x, end_y - y) * 2))
            for i in range(steps + 1):
                px = x + (end_x - x) * i / steps
                py = y + (end_y - y) * i / steps
                # World-space variation stays continuous where the paths join.
                variation = .55 * math.sin(px * 1.07 + py * .83) + .30 * math.sin(px * 2.9 - py * 2.1)
                for painter, base in zip(painters, (20, 18.6, 16.7)):
                    radius = (base + variation) * scale
                    cx, cy = px * scale, py * scale
                    painter.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=255)

    with Image.open(texture) as source:
        grain = source.convert("RGB")
    colors = Image.new("RGB", size)
    for row, y in enumerate(range(0, size[1], grain.height)):
        for col, x in enumerate(range(0, size[0], grain.width)):
            tile = ImageOps.mirror(grain) if col % 2 else grain
            colors.paste(ImageOps.flip(tile) if row % 2 else tile, (x, y))

    rng = random.Random(291)
    samples = [max(75, min(236, round(rng.gauss(209, 24)))) for _ in range(8192)]
    thread = Image.frombytes("L", size, bytes(rng.choices(samples, k=size[0] * size[1])))
    thread = ImageOps.colorize(thread, "#25221d", "#fff4d9")
    road = Image.new("RGBA", size)
    road.paste((46, 43, 39, 255), mask=masks[0])
    road.paste(thread.convert("RGBA"), mask=masks[1])
    road.paste(colors.convert("RGBA"), mask=masks[2])
    road.save(output, optimize=True)
