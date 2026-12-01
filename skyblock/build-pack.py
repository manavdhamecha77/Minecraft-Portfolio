"""Compile the island's asset dependency graph from the locally supplied Java resource pack."""
import argparse
import base64
import copy
import json
import struct
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BLOCKS = """
grass_block dirt stone andesite cobblestone mossy_cobblestone stone_bricks cracked_stone_bricks
mossy_stone_bricks coarse_dirt gravel dirt_path spruce_planks oak_planks spruce_stairs spruce_slab
stone_brick_stairs stone_brick_slab spruce_trapdoor spruce_door stripped_spruce_log oak_log oak_leaves
glass_pane spruce_fence spruce_fence_gate lantern iron_chain torch lectern bookshelf enchanting_table
anvil blast_furnace furnace crafting_table barrel chest red_bed flower_pot potted_poppy potted_fern
poppy dandelion oxeye_daisy cornflower short_grass tall_grass fern amethyst_cluster red_wool white_wool
cobblestone_wall stone_button spruce_sign spruce_hanging_sign spruce_wall_sign spruce_wall_hanging_sign bell vine lava_cauldron item_frame
""".split()
DISPLAY_ITEMS = "redstone ender_pearl comparator clock emerald leather bread paper iron_pickaxe".split()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def identifier(value):
    return value.removeprefix("minecraft:")


class ResourcePack:
    def __init__(self, root):
        self.assets = root / "assets" / "minecraft"
        self.data = {
            "metadata": read(root / "pack.mcmeta")["pack"],
            "states": {}, "models": {}, "textures": {}, "particles": {},
            # Plains samples (50,173) in the supplied 256x256 colormap PNGs.
            "tints": {"grass": [v/255 for v in (145,189,89)], "foliage": [v/255 for v in (119,171,47)]},
        }

    def texture(self, name):
        name = identifier(name)
        if name not in self.data["textures"]:
            path = self.assets / "textures" / (name + ".png")
            binary = path.read_bytes()
            width, height = struct.unpack(">II", binary[16:24])
            entry = {"width": width, "height": height, "src": "data:image/png;base64," + base64.b64encode(binary).decode()}
            meta = Path(str(path) + ".mcmeta")
            if meta.exists():
                entry.update(read(meta))
            self.data["textures"][name] = entry
        return name

    @cache
    def inherited_model(self, name):
        if name in ("builtin/generated", "builtin/entity"):
            return {}
        path = self.assets / "models" / (name + ".json")
        if not path.exists():
            return {}
        child = read(path)
        parent = self.inherited_model(identifier(child["parent"])) if "parent" in child else {}
        return {**parent, **child, "textures": {**parent.get("textures", {}), **child.get("textures", {})}}

    def texture_ref(self, ref, variables):
        visited = set()
        while isinstance(ref, str) and ref.startswith("#"):
            if ref in visited or ref[1:] not in variables:
                raise ValueError(f"Unresolved texture reference {ref} in {variables}")
            visited.add(ref)
            ref = variables[ref[1:]]
        # 1.21.4+ can store textures as {"force_translucent": true, "sprite": "minecraft:block/..."}
        if isinstance(ref, dict):
            ref = identifier(ref.get("sprite", "block/missing"))
        return self.texture(ref)

    def model(self, name):
        name = identifier(name)
        if name not in self.data["models"]:
            raw = self.inherited_model(name)
            elements = copy.deepcopy(raw.get("elements", []))
            for element in elements:
                for face in element["faces"].values():
                    face["texture"] = self.texture_ref(face["texture"], raw["textures"])
            self.data["models"][name] = {"elements": elements, "ambientocclusion": raw.get("ambientocclusion", True)}
        return name

    def state(self, block_id):
        state = read(self.assets / "blockstates" / (block_id + ".json"))
        applies = state["variants"].values() if "variants" in state else (part["apply"] for part in state["multipart"])
        for alternatives in applies:
            for variant in alternatives if isinstance(alternatives, list) else [alternatives]:
                variant["model"] = self.model(variant["model"])
        self.data["states"][block_id] = state

    def directional(self, block_id, elements):
        name = "block/" + block_id
        self.data["models"][name] = {"elements": elements, "ambientocclusion": False}
        self.data["states"][block_id] = {"variants": {
            "facing=" + side: {"model": name, "y": angle} for side, angle in
            (("north", 0), ("east", 90), ("south", 180), ("west", 270))
        }}

    def special_models(self):
        # Single chests use the native 64x64 block-entity sheet; JSON specifies particles only.
        sheet = self.texture("entity/chest/normal")
        def chest_box(origin, size, uv):
            x, y, z = origin
            w, h, d = size
            u, v = uv
            layout = {
                "north": [u+d, v+d, u+d+w, v+d+h],
                "east": [u+d+w, v+d, u+2*d+w, v+d+h],
                "south": [u+2*d+w, v+d, u+2*d+2*w, v+d+h],
                "west": [u, v+d, u+d, v+d+h],
                "up": [u+d, v, u+d+w, v+d],
                "down": [u+d+w, v, u+d+2*w, v+d],
            }
            return {"from": origin, "to": [x+w, y+h, z+d], "faces": {
                name: {"texture": sheet, "uv": [v/4 for v in rect]} for name, rect in layout.items()}}
        self.directional("chest", [
            chest_box([1,0,1], [14,10,14], [0,19]), chest_box([1,10,1], [14,4,14], [0,0]),
            chest_box([7,7,0], [2,4,1], [0,0]),
        ])
        frame_model = self.data["models"]["block/item_frame"]["elements"]
        for item in DISPLAY_ITEMS:
            # For the decorative clock, select a fixed frame from the time dispatch.
            definition = read(self.assets / "items" / (item + ".json"))["model"]
            model = "item/clock_00" if item == "clock" else identifier(definition["model"])
            raw = self.inherited_model(model)
            texture = self.texture_ref(raw["textures"]["layer0"], raw["textures"])
            icon = {"from": [3.3,3.3,15.25], "to": [12.7,12.7,15.25],
                    "faces": {"north": {"texture": texture, "uv": [0,0,16,16]}}}
            self.directional("display_" + item, [*frame_model, icon])
        # Entity-rendered open book. Native sheet is 64x32; UVs below are its pixel rectangles.
        sheet = self.texture("entity/enchantment/enchanting_table_book")
        book = []
        for left in (True, False):
            x0, x1 = (2,8) if left else (8,14)
            angle = 18 if left else -18
            cover_u = 0 if left else 16
            pages_u = 1 if left else 13
            for height, inset, rect in [(16,0,[cover_u,0,cover_u+6,10]), (16.32,.65,[pages_u,11,pages_u+5,19])]:
                book.append({
                    "from": [x0 + (inset if left else 0),height,3+inset],
                    "to": [x1 - (0 if left else inset),height+.28,13-inset],
                    "rotation": {"axis":"z","origin":[8,16,8],"angle":angle},
                    "faces": {face: {"texture": sheet, "uv":[rect[0]/4,rect[1]/2,rect[2]/4,rect[3]/2]}
                              for face in ("up","down","north","south","east","west")},
                    "motion": "book",
                })
        self.data["models"]["block/enchanting_table"]["elements"].extend(book)

    def build(self):
        for block_id in BLOCKS:
            self.state(block_id)
        self.special_models()
        for effect in ("smoke", "enchant"):
            refs = read(self.assets / "particles" / (effect + ".json"))["textures"]
            self.data["particles"][effect] = [self.texture("particle/" + identifier(ref)) for ref in refs]
        self.texture("gui/sprites/hud/crosshair")
        self.texture("font/ascii")
        return self.data


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", type=Path, default=ROOT.parent / "texture-pack")
    parser.add_argument("--output", type=Path, default=ROOT / "dist" / "assets" / "generated" / "resources.js")
    args = parser.parse_args()
    pack = ResourcePack(args.pack).build()
    output = "const PACK = " + json.dumps(pack, separators=(",", ":")) + ";\n"
    args.output.write_text(output, encoding="utf-8")
    print(f"Compiled {len(pack['states'])} block IDs, {len(pack['models'])} models and {len(pack['textures'])} textures.")
