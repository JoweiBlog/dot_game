"""Draw original, brand-independent chat-icon tiers for Message Storm. Requires Pillow."""
from pathlib import Path
from math import sin, cos, tau
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent / "art-source/office-kit"
for level in range(3):
    image = Image.new('RGBA', (896, 896))
    g = ImageDraw.Draw(image)
    def rect(box, radius, fill, outline=None, width=1):
        g.rounded_rectangle(tuple(int(v*2) for v in box), radius*2, fill=fill, outline=outline, width=width*2)
    def circle(x, y, r, fill):
        g.ellipse(((x-r)*2,(y-r)*2,(x+r)*2,(y+r)*2),fill=fill)
    purple = ('#5a548a','#6553a0','#44366f')[level]
    dark = '#2e304e'
    n = 4 if level == 0 else 8
    for i in range(n):
        a = tau*i/n
        circle(224+cos(a)*190,224+sin(a)*190,7 if level<2 else 10,'#79d8c4')
    if level == 2:
        for i in range(8):
            start=i*45+7
            g.arc((42*2,42*2,406*2,406*2),start,start+27,fill='#a9f0dd',width=6*2)
    # The back layers form a stack of software chat windows, not a physical screen.
    for i in reversed(range(level+1)):
        shift = i*13
        rect((78+shift,78-shift,367+shift,366-shift),52,purple,dark,6)
    rect((87,88,356,345),43,purple,'#b9e2d9',3)
    rect((113,124,287,246),29,'#c1e9dc',dark,5)
    g.polygon([(139*2,235*2),(132*2,270*2),(177*2,244*2)],fill='#c1e9dc')
    rect((171,195,330,300),27,'#fff2d9',dark,5)
    g.polygon([(280*2,289*2),(317*2,325*2),(308*2,288*2)],fill='#fff2d9')
    for x in (208,248,288):
        circle(x,245,7,purple)
    circle(322,111,29,dark)
    circle(322,108,24,'#f4796e')
    circle(315,100,7,'#ffc5a6')
    if level == 2:
        circle(112,321,6,'#fff2d9')
        circle(132,321,6,'#fff2d9')
        circle(152,321,6,'#fff2d9')
    image = image.resize((448,448),Image.Resampling.LANCZOS)
    folder = root / f'weapons/message-storm/v{level+1}/topdown'
    folder.mkdir(parents=True,exist_ok=True)
    image.save(folder/'idle-open.png')
