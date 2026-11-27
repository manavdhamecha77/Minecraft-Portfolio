import json
content = open('d:/Coding/Projects/3D Portfolio/skyblock/dist/resources.js', encoding='utf-8').read()
data = json.loads(content[len('const PACK = '):-2])
models_to_check = [
    'block/grass_block', 'block/spruce_planks', 'block/spruce_stairs',
    'block/lantern', 'block/glass_pane_post', 'block/oak_log',
    'block/enchanting_table', 'block/chest', 'block/item_frame'
]
for m in models_to_check:
    model = data['models'].get(m)
    if model:
        elems = len(model.get('elements', []))
        print(f'{m}: {elems} elements')
    else:
        print(f'{m}: NOT FOUND')

print()
print('States sample:', list(data['states'].keys())[:15])
print()

# Check a grass_block model
grass = data['models'].get('block/grass_block')
if grass:
    for elem in grass.get('elements', []):
        faces = {k: v['texture'] for k,v in elem.get('faces', {}).items()}
        print('Grass element from/to:', elem.get('from'), '->', elem.get('to'))
        print('  faces:', faces)
