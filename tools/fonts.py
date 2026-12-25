"""把标题字体裁成游戏里用到的字，输出 woff2。

python3 -I tools/fonts.py FONTTOOLS_DIR SRC.ttf CHARS.txt OUT.woff2 [字重]

FONTTOOLS_DIR 是解开的 fontTools 包目录。woff2 要用 brotli 压缩，这里借 Node 自带的实现，
不需要额外安装 Python 扩展。字体改名是 OFL 的要求（Reserved Font Name 不能用于修改版）。
"""
import subprocess, sys, types

lib, src, chars, out = sys.argv[1:5]
weight = float(sys.argv[5]) if len(sys.argv) > 5 else None
sys.path.insert(0, lib)

shim = types.ModuleType("brotli")
shim.MODE_FONT = 2
JS = "const z=require('zlib'),a=[];process.stdin.on('data',d=>a.push(d)).on('end',()=>{const b=Buffer.concat(a),c=z.constants;process.stdout.write(z.brotliCompressSync(b,{params:{[c.BROTLI_PARAM_MODE]:2,[c.BROTLI_PARAM_QUALITY]:11,[c.BROTLI_PARAM_SIZE_HINT]:b.length}}))})"
shim.compress = lambda data, mode=2, quality=11, lgwin=22: subprocess.run(["node", "-e", JS], input=bytes(data), stdout=subprocess.PIPE, check=True).stdout
sys.modules["brotli"] = shim

from fontTools import subset  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402

text = open(chars, encoding="utf8").read()
o = subset.Options()
o.layout_features = ["kern", "mark", "mkmk"]
o.hinting = False
o.notdef_outline = True
o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
o.flavor = "woff2"
font = TTFont(src)
s = subset.Subsetter(o)
s.populate(text=text)
s.subset(font)
if weight and "fvar" in font:
    from fontTools.varLib import instancer  # noqa: E402
    font = instancer.instantiateVariableFont(font, {"wght": weight})
family = "Cindersail Serif" if weight else "Cindersail Numerals"
for rec in font["name"].names:
    if rec.nameID in (1, 3, 4, 6):
        rec.string = family.replace(" ", "") if rec.nameID == 6 else family
missing = [c for c in text if ord(c) not in font.getBestCmap()]
font.flavor = "woff2"
font.save(out)
print(out, "字数", len(font.getBestCmap()), "缺字", "".join(missing[:60]))
