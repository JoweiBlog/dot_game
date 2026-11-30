"""Prepare the local first-level TTFs from the original Google Fonts downloads."""
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

repo = Path(__file__).resolve().parent.parent
project = repo
sources = Path(sys.argv[1])
target = project / "assets/resources/office/fonts"
target.mkdir(parents=True, exist_ok=True)


def write_font(font, filename, family, style, chars):
    missing = {char for char in chars if ord(char) not in font.getBestCmap()}
    if missing:
        raise ValueError(f"{family} missing glyphs: {''.join(sorted(missing))}")
    options = subset.Options()
    options.name_IDs = ["*"]
    optimizer = subset.Subsetter(options=options)
    optimizer.populate(text=chars)
    optimizer.subset(font)
    names = font["name"]
    full_name = f"{family} {style}"
    for record in list(names.names):
        values = {1: family, 2: style, 3: full_name, 4: full_name, 6: full_name.replace(" ", ""),
                  16: family, 17: style}
        if record.nameID in values:
            names.setName(values[record.nameID], record.nameID, record.platformID,
                          record.platEncID, record.langID)
    font.save(target / filename)


ui_sources = (
    project / "assets/scripts/presentation/OfficeBattle.ts",
    repo / "assets/scripts/battle/battle.js",
    repo / "assets/scripts/battle/enemy-dialogue.js",
)
ui_text = "\n".join(path.read_text(encoding="utf-8") for path in ui_sources)
chinese = "".join(sorted(set(re.findall(r"[\u3400-\u9fff]", ui_text))))
numeric = " 0123456789V+−-:/.%"
write_font(TTFont(sources / "ZCOOLKuaiLe-Regular.ttf"), "office-chinese.ttf",
           "Office Chinese", "Regular", chinese + numeric + "TOD" + "，。！？；：（）·…")
nunito = instantiateVariableFont(TTFont(sources / "Nunito-variable.ttf"), {"wght": 800})
write_font(nunito, "office-numbers.ttf", "Office Numbers", "ExtraBold", numeric)
