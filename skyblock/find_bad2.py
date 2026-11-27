import json
from pathlib import Path
assets = Path('d:/Coding/Projects/3D Portfolio/texture-pack/assets/minecraft')

# Check inherited model chain
import sys
sys.setrecursionlimit(500)

def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def identifier(value):
    return value.removeprefix("minecraft:")

def inherited_model(assets, name, seen=None):
    if seen is None:
        seen = set()
    if name in seen:
        return {}
    seen.add(name)
    if name == "builtin/generated":
        return {}
    path = assets / "models" / (name + ".json")
    if not path.exists():
        print(f"MISSING MODEL: {name}")
        return {}
    child = read(path)
    parent = {}
    if "parent" in child:
        parent = inherited_model(assets, identifier(child["parent"]), seen)
    merged = {**parent, **child, "textures": {**parent.get("textures", {}), **child.get("textures", {})}}
    # Check for dict textures
    for k, v in merged.get("textures", {}).items():
        if isinstance(v, dict):
            print(f"DICT TEXTURE in {name}: key={k} value={v}")
    return merged

# Test problematic blocks
for block in ['grass_block', 'dirt', 'stone', 'spruce_stairs', 'oak_log', 'spruce_planks', 'glass_pane', 'lantern', 'enchanting_table']:
    print(f"Testing {block}...")
    try:
        m = inherited_model(assets, "block/" + block)
        texs = m.get("textures", {})
        for k, v in texs.items():
            if isinstance(v, dict):
                print(f"  BAD: {k} = {v}")
    except Exception as e:
        print(f"  ERROR: {e}")
print("Done")
