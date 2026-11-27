import json, traceback
from pathlib import Path
assets = Path('d:/Coding/Projects/3D Portfolio/texture-pack/assets/minecraft')

def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def identifier(value):
    return value.removeprefix("minecraft:")

from functools import lru_cache

@lru_cache(maxsize=None)
def inherited_model(name):
    if name == "builtin/generated" or name == "builtin/entity":
        return "{}"
    path = assets / "models" / (name + ".json")
    if not path.exists():
        return "{}"
    child = read(path)
    parent = {}
    if "parent" in child:
        try:
            parent = json.loads(inherited_model(identifier(child["parent"])))
        except:
            pass
    merged = {**parent, **child, "textures": {**parent.get("textures", {}), **child.get("textures", {})}}
    return json.dumps(merged)

BLOCKS = """
grass_block dirt stone andesite cobblestone mossy_cobblestone stone_bricks cracked_stone_bricks
mossy_stone_bricks coarse_dirt gravel dirt_path spruce_planks oak_planks spruce_stairs spruce_slab
stone_brick_stairs stone_brick_slab spruce_trapdoor spruce_door stripped_spruce_log oak_log oak_leaves
glass_pane spruce_fence spruce_fence_gate lantern iron_chain torch lectern bookshelf enchanting_table
anvil blast_furnace furnace crafting_table barrel chest red_bed flower_pot potted_poppy potted_fern
poppy dandelion oxeye_daisy cornflower short_grass tall_grass fern amethyst_cluster red_wool white_wool
cobblestone_wall stone_button spruce_sign spruce_hanging_sign vine lava_cauldron item_frame
""".split()

for block in BLOCKS:
    bs_path = assets / "blockstates" / (block + ".json")
    if not bs_path.exists():
        print(f"MISSING BLOCKSTATE: {block}")
        continue
    try:
        state = read(bs_path)
        applies = state["variants"].values() if "variants" in state else (part["apply"] for part in state.get("multipart", []))
        for alts in applies:
            for variant in (alts if isinstance(alts, list) else [alts]):
                model_name = identifier(variant["model"])
                raw_json = inherited_model(model_name)
                raw = json.loads(raw_json)
                for elem in raw.get("elements", []):
                    for face_name, face_data in elem.get("faces", {}).items():
                        tex = face_data.get("texture", "")
                        if isinstance(tex, dict):
                            print(f"DICT TEXTURE: block={block} model={model_name} face={face_name} tex={tex}")
    except Exception as e:
        print(f"ERROR in {block}: {traceback.format_exc()[:200]}")

print("Scan complete.")
