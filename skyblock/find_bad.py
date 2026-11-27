import json
from pathlib import Path
assets = Path('d:/Coding/Projects/3D Portfolio/texture-pack/assets/minecraft')
for f in assets.glob('models/block/*.json'):
    try:
        data = json.loads(f.read_text(encoding='utf-8-sig'))
        for elem in data.get('elements', []):
            for face, fd in elem.get('faces', {}).items():
                if isinstance(fd.get('texture'), dict):
                    print(f'{f.name}: face {face} texture is dict')
    except Exception as e:
        print(f'ERROR in {f.name}: {e}')
