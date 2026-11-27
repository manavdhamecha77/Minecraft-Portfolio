import json, copy, struct, base64, traceback
from pathlib import Path
from functools import cache

ROOT = Path(__file__).resolve().parent
PACK_ROOT = ROOT.parent / "texture-pack"
assets = PACK_ROOT / "assets" / "minecraft"

def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))

def identifier(value):
    return value.removeprefix("minecraft:")

@cache
def inherited_model(name):
    if name == "builtin/generated" or name == "builtin/entity":
        return {}
    path = assets / "models" / (name + ".json")
    if not path.exists():
        return {}
    child = read(path)
    parent = inherited_model(identifier(child["parent"])) if "parent" in child else {}
    return {**parent, **child, "textures": {**parent.get("textures", {}), **child.get("textures", {})}}

def texture_ref(ref, variables):
    visited = set()
    while isinstance(ref, str) and ref.startswith("#"):
        if ref in visited or ref[1:] not in variables:
            raise ValueError(f"Unresolved texture reference {ref!r} in {variables}")
        visited.add(ref)
        ref = variables[ref[1:]]
    if isinstance(ref, dict):
        raise ValueError(f"texture is a dict: {ref}")
    return ref

# Test all BLOCKS in the original list
BLOCKS = """
grass_block dirt stone andesite cobblestone mossy_cobblestone stone_bricks cracked_stone_bricks
mossy_stone_bricks coarse_dirt gravel dirt_path spruce_planks oak_planks spruce_stairs spruce_slab
stone_brick_stairs stone_brick_slab spruce_trapdoor spruce_door stripped_spruce_log oak_log oak_leaves
glass_pane spruce_fence spruce_fence_gate lantern iron_chain torch lectern bookshelf enchanting_table
anvil blast_furnace furnace crafting_table barrel chest red_bed flower_pot potted_poppy potted_fern
poppy dandelion oxeye_daisy cornflower short_grass tall_grass fern amethyst_cluster red_wool white_wool
cobblestone_wall stone_button spruce_sign spruce_hanging_sign vine lava_cauldron item_frame
""".split()

for block_id in BLOCKS:
    bs_path = assets / "blockstates" / (block_id + ".json")
    if not bs_path.exists():
        print(f"MISSING BLOCKSTATE: {block_id}")
        continue
    try:
        state = read(bs_path)
        applies = state["variants"].values() if "variants" in state else (part["apply"] for part in state.get("multipart", []))
        for alts in applies:
            for variant in (alts if isinstance(alts, list) else [alts]):
                model_name = identifier(variant["model"])
                raw = inherited_model(model_name)
                elements = copy.deepcopy(raw.get("elements", []))
                for element in elements:
                    for face_name, face_data in element.get("faces", {}).items():
                        try:
                            result = texture_ref(face_data["texture"], raw.get("textures", {}))
                        except Exception as e:
                            print(f"FAIL: block={block_id} model={model_name} face={face_name}: {e}")
    except Exception as e:
        print(f"ERROR in {block_id}: {traceback.format_exc()[:300]}")

print("Done")
