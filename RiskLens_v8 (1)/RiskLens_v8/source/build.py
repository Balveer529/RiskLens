"""Rebuild RiskLens v8 after editing the interface modules.

Usage (from this folder):  python build.py
The modules in modules/ are joined in file-name order (01_..., 02_..., ...) and placed inside
../RiskLens_v8.html and ../run_with_device_protection/index.html between the RL8-UI markers.
Everything outside the markers (the core app, libraries and question set) is left untouched.
"""
from pathlib import Path
import sys
here = Path(__file__).resolve().parent
mods = here / "modules"
css = "".join(p.read_text(encoding="utf-8") for p in sorted(mods.glob("*.css")))
js = "".join(p.read_text(encoding="utf-8") for p in sorted(mods.glob("*.js"))).replace("</script", "<\\/script")
targets = [Path(a) for a in sys.argv[1:]] or [here.parent / "RiskLens_v8.html", here.parent / "run_with_device_protection" / "index.html"]
for t in targets:
    s = t.read_text(encoding="utf-8")
    for tag, body in (("CSS", "<style>" + css + "</style>"), ("JS", "<script>" + js + "</script>")):
        a, b = f"<!--RL8-UI-{tag}-->", f"<!--/RL8-UI-{tag}-->"
        i, j = s.find(a), s.find(b)
        if i < 0 or j < 0:
            sys.exit(f"{t}: markers {a} not found")
        s = s[:i + len(a)] + body + s[j:]
    t.write_text(s, encoding="utf-8")
    print("updated", t)
