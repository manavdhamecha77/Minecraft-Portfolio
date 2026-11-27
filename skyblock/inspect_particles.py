import json
content = open('d:/Coding/Projects/3D Portfolio/skyblock/dist/resources.js', encoding='utf-8').read()
data = json.loads(content[len('const PACK = '):-2])
print('Particles:', data.get('particles'))
print()
particle_textures = [k for k in data['textures'].keys() if k.startswith('particle/')]
print('Particle textures:', particle_textures)
