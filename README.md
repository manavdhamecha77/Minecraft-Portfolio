# 3D Minecraft Portfolio — Skyblock World

An authentic Minecraft-inspired 3D portfolio built with vanilla JavaScript and WebGL, featuring a handcrafted floating island with portfolio sections represented as medieval structures.

## Features

✨ **Authentic Minecraft Graphics**
- 133 real Minecraft textures from official resource pack
- Proper block models (stairs, slabs, fences, doors, etc.)
- Per-face texture mapping (grass top/side/bottom)
- Vanilla Minecraft lighting with ambient occlusion
- Particle effects (smoke, enchantment glyphs)

🏗️ **Handcrafted Structures**
- Welcome Pavilion (Spawn)
- Medieval Oak Cottage (About Me)
- Enchanting Sanctuary (Skills)
- Blacksmith Workshop (Projects)
- Journey Garden (Experience & Education)
- Postal Station (Contact)
- Custom Oak Tree Landmark

🎮 **Full Minecraft-Style Controls**
- WASD movement
- Mouse look (first-person)
- Space to jump
- Shift to sneak
- Ctrl to sprint
- E to interact with stations
- Esc for overview/menu

🌍 **Floating Island World**
- 36×36 irregular terrain
- Natural grass/dirt/stone layers
- Void respawn system
- Pathways connecting all areas
- Decorative foliage (400+ plants)

## Quick Start

### 1. Install Dependencies
```bash
# Python 3.7+ required for resource pack compilation
python --version
```

### 2. Build Resource Pack (Already Done)
```bash
cd skyblock
python build-pack.py
```

### 3. Run Local Server
```bash
cd skyblock/dist
python -m http.server 8000
```

### 4. Open in Browser
Navigate to: **http://localhost:8000**

## Controls

| Key | Action |
|-----|--------|
| W/A/S/D | Move forward/left/backward/right |
| Mouse | Look around |
| Space | Jump |
| Shift | Sneak (slower, prevents falling off edges) |
| Ctrl | Sprint (faster) |
| E | Interact with portfolio stations |
| Esc | Toggle overview camera / pause |

**Mobile/Touch**: On-screen buttons appear automatically

## Project Structure

```
3D Portfolio/
├── skyblock/
│   ├── build-pack.py           # Resource pack compiler
│   ├── validate.js             # Validation script
│   ├── IMPLEMENTATION_SUMMARY.md
│   └── dist/                   # Deployable application
│       ├── index.html          # Entry point
│       ├── style.css           # UI styles
│       ├── resources.js        # Compiled Minecraft assets (183 KB)
│       ├── portfolio.js        # Portfolio data
│       ├── layout.js           # World generation
│       ├── mesh.js             # Geometry compiler
│       └── game.js             # WebGL renderer
└── texture-pack/               # Minecraft 1.21.4 resource pack
    └── assets/minecraft/
        ├── blockstates/        # Block state definitions
        ├── models/block/       # JSON block models
        └── textures/block/     # 16×16 PNG textures
```

## Technical Details

### Rendering Engine
- **WebGL 1.0** — Hardware-accelerated 3D graphics
- **Custom Voxel Renderer** — Optimized for Minecraft-style blocks
- **Texture Atlas** — Single 16×N texture for all blocks
- **Face Culling** — Hidden faces removed for performance
- **Layered Rendering** — Opaque → Clouds → Transparent → Particles

### World Generation
- **Modular Structure System** — Each building is a reusable function
- **Deterministic** — Same seed produces same world
- **Block Palette** — 68 different Minecraft block types
- **Dynamic Foliage** — Procedurally placed flowers and grass

### Physics
- **Collision Detection** — Accurate per-block hitboxes
- **Gravity** — 23 m/s² (Minecraft standard)
- **Jump** — 8.2 m/s initial velocity
- **Sneak Edge Prevention** — Can't walk off edges while sneaking

### Performance
- **~20,000 triangles** — Total world geometry
- **60 FPS** — Target frame rate on desktop
- **Mobile Optimized** — Touch controls + reduced pixel density
- **Static Geometry** — Pre-compiled vertex buffers

## Portfolio Content

### About Me
- Biography
- 6 Major Achievements (hackathon wins, research papers)

### Skills
- 40 Technical Skills (TypeScript, React, Python, ML, etc.)

### Projects
- 7 Featured Projects with GitHub links and live demos
- 3 Professional Certificates

### Experience & Education
- Fastrac Internship (Software Engineer)
- SVNIT Surat (B.Tech AI, CGPA 8.73)
- School Education

### Contact
- GitHub: manavdhamecha77
- LinkedIn: manavdhamecha
- Email: manavdhamecha77@gmail.com

## Development

### Modify World Layout
Edit `skyblock/dist/layout.js`:
- Structure positions: `CONFIG.origins`
- Terrain size: `CONFIG.terrain`
- Add new structures: Create function + call in `initWorld()`

### Add New Blocks
1. Add block ID to `BLOCKS` list in `build-pack.py`
2. Run `python build-pack.py` to recompile
3. Use `place(x, y, z, 'block_id', {properties})` in layout.js

### Modify Rendering
Edit `skyblock/dist/game.js`:
- Shader code: `VERT_SRC` and `FRAG_SRC`
- Lighting: `base` values in `compileWorld` loop
- Fog distance: `u_fogStart` and `u_fogEnd`

### Update Portfolio Data
Edit `skyblock/dist/portfolio.js`:
- Skills: `skills` array
- Projects: `projects` array
- Experience: `experienceBullets` and `education`

## Validation

Run the validation script to verify everything is correctly configured:

```bash
cd skyblock
node validate.js
```

Expected output:
```
✓ resources.js (183.5 KB) contains textures, models, states
✓ 8/8 critical blocks found
✓ All required exports present in layout.js, mesh.js, game.js
✓ Script load order correct
✓ Total bundle: 239.5 KB
```

## Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Fully supported |
| Firefox | 88+ | ✅ Fully supported |
| Edge | 90+ | ✅ Fully supported |
| Safari | 14+ | ✅ Supported |
| Mobile Chrome | Latest | ✅ Supported |
| Mobile Safari | 14+ | ✅ Supported |

**Requirements**:
- WebGL 1.0 support
- Pointer Lock API (for first-person camera)
- ES6+ JavaScript

## Deployment

### Static Hosting (Recommended)
Deploy the `skyblock/dist/` folder to any static host:
- **Vercel**: `vercel dist`
- **Netlify**: Drag & drop `dist` folder
- **GitHub Pages**: Push `dist` contents to `gh-pages` branch
- **Cloudflare Pages**: Connect repo, set build output to `skyblock/dist`

### Server Requirements
- **None** — Pure client-side application
- **MIME types**: Ensure `.js` serves as `text/javascript`
- **CORS**: Not required (all assets local)

## Known Limitations

1. **Resource Pack Licensing**: The included texture pack is for educational/portfolio use. Verify licensing before commercial deployment.
2. **Mobile Performance**: Slower on devices < 2016 (reduce render resolution)
3. **Pointer Lock**: Some browsers require HTTPS for pointer lock API
4. **Bundle Size**: 240 KB initial load (acceptable for portfolio site)

## Credits

- **Texture Pack**: Minecraft Java Edition (Mojang Studios)
- **World Design**: Inspired by Skyblock survival maps
- **Developer**: Manav Dhamecha
- **Framework**: Vanilla JavaScript + WebGL (no external libraries)

## License

**Code**: MIT License (see game.js, layout.js, mesh.js)  
**Textures**: Mojang Studios (Minecraft) — Educational use only  
**Portfolio Content**: © 2026 Manav Dhamecha

---

**Live Portfolio**: [Open in Browser](http://localhost:8000)  
**GitHub**: [manavdhamecha77](https://github.com/manavdhamecha77)  
**Contact**: manavdhamecha77@gmail.com
