"""Extract the ImageGen 4 x 3 sheet; keep transparent alpha and existing feet anchor."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
folder = root / 'art-source/office-kit/enemies/blame-shifter'
sheet = Image.open(folder / 'skills-sheet.png').convert('RGBA')
names = ['walk-01', 'walk-02', 'walk-03', 'walk-04', 'hit-01', 'hit-light',
         'death-03', 'blame-warning', 'blame-point', 'blame-fail', 'blame-point-02', 'pan']
frames = []
for i, name in enumerate(names):
    col, row = i % 4, i // 4
    part = sheet.crop((round(col * sheet.width / 4), round(row * sheet.height / 3),
                       round((col + 1) * sheet.width / 4), round((row + 1) * sheet.height / 3)))
    # Remove isolated near-transparent boundary noise for stable extraction only.
    box = part.getchannel('A').point(lambda a: 255 if a > 32 else 0).getbbox()
    frames.append(part.crop(box))
scale = 318 / frames[0].height
for name, part in zip(names, frames):
    canvas = Image.new('RGBA', (448, 384))
    if name == 'pan':
        factor = min(350 / part.width, 240 / part.height)
        part = part.resize((round(part.width * factor), round(part.height * factor)), Image.Resampling.LANCZOS)
        at = ((448 - part.width) // 2, (384 - part.height) // 2)
    else:
        factor = min(scale, 410 / part.width, 340 / part.height)
        part = part.resize((round(part.width * factor), round(part.height * factor)), Image.Resampling.LANCZOS)
        at = ((448 - part.width) // 2, 352 - part.height)
    canvas.alpha_composite(part, at)
    canvas.save(folder / (name + '.png'))
# Only the final death pose is used by the current renderer.
for name in ['death-01', 'death-02']:
    Image.open(folder / 'death-03.png').save(folder / (name + '.png'))
preview = Image.new('RGBA', (448 * 4, 384 * 3))
for i, name in enumerate(names):
    preview.alpha_composite(Image.open(folder / (name + '.png')), (i % 4 * 448, i // 4 * 384))
preview.save(folder / 'preview.png')
