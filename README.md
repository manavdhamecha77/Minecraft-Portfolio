# Skyblock Portfolio

My interactive portfolio on a floating island. Walk through the world to find my projects, skills, education, experience, and achievements, or open **View Portfolio** from the title screen to read them directly.

Built with vanilla JavaScript and WebGL. The site runs in the browser from static files.

> **Unofficial Minecraft-inspired project. Mojang and Microsoft do not approve, sponsor, or operate this site.**

![First-person view from spawn, with the cottage, landmark oak, and workshop visible](skyblock/dist/assets/visuals/image_1.png)

## Explore the island

Choose **Enter World** to spawn after a two-second loading animation. At your first spawn, you can start an eight-step guided tour or explore freely. The tour teaches movement and camera controls, then takes you from the guidebook to the island's landmarks. A small marker and directional cue help you find the next object. When a step asks you to read a book, the next instruction appears after you close it.

You can go back, move forward, skip a step, or leave the tour at any time. Completion and dismissal are saved in your browser. To take the tour again, select **Restart Tour** in the game menu. Interaction hints still appear when you aim at an object within reach.

| Where | What you can find |
| --- | --- |
| Spawn pavilion | The written guidebook and island map in your starting hotbar |
| Cottage | The About Me and Achievements book on a lectern |
| Enchanting sanctuary | Skills grouped by Web & Interfaces, Data & AI, and Tools & Systems |
| Blacksmith workshop | Project barrels with descriptions, tech stacks, source links, and demos where available |
| Journey Garden | Separate lecterns for Experience and Education |
| Postal station | Email, GitHub, and LinkedIn contact icons |

Select the written guidebook or map in your hotbar, aim at open air, then interact to open it. The map marks the island's regions and your current position.

## In-game interfaces

- **Books** open as two-page spreads with parchment textures, page numbers, and pixel-art page arrows. Content flows across pages without internal scrolling. Projects and skill categories start on fresh pages, and achievements and education are grouped in pairs where they fit.
- **Inventory** has an interactive hotbar and storage slots, a player preview, and the armor, offhand, and crafting areas. Crafting and furnace panels are read-only displays.
- **Game menu** lets you resume, open the portfolio, restart the tour, reset to spawn, or return to the title screen.
- **Mobile landscape** provides a D-pad, drag-to-look, and separate buttons for jumping, interacting, inventory, and pause. A rotate screen holds gameplay in portrait. The title and game menus fit the landscape viewport without scrolling.
- **Adventure-style exploration** keeps the island intact. You can interact with doors and portfolio objects, and respawn after falling into the void.

## Controls

| Action | Desktop | Mobile landscape |
| --- | --- | --- |
| Move and look | W/A/S/D. Click the world to capture the mouse, then move it to look. | Use the D-pad and drag the world to look. |
| Jump and sneak | Space to jump, Shift to sneak | Jump button and center D-pad button |
| Sprint | Ctrl while moving | — |
| Interact | Right-click | Tap **Interact** |
| Select a hotbar slot | 1–9 or mouse wheel | Tap the slot |
| Open inventory | E | Inventory button beside the hotbar |
| Pause or close an interface | Escape | Pause button or the interface's close control |
| Turn a book spread | Page arrows or Left/Right arrow keys | Tap a page arrow |
| Use tour buttons with the mouse captured | Tab releases the pointer and focuses the dialogue controls. | Tap the dialogue buttons. |

## Screenshots

| Title screen | Game menu |
| --- | --- |
| ![Title screen with Enter World, View Portfolio, and Credits](skyblock/dist/assets/visuals/image_4.png) | ![Game menu with Restart Tour and Reset Spawn](skyblock/dist/assets/visuals/image_2.png) |

![Landscape touch layout with D-pad, hotbar, pause, and action buttons](skyblock/dist/assets/visuals/image_3.png)

## Run locally

Use a browser with WebGL support and run this command from the repository root.

```bash
python -m http.server 8000 --directory skyblock/dist
```

Open <http://localhost:8000>. On Windows, `py` can be used in place of `python`.

## Deploy

Set the publish directory to `skyblock/dist` and preserve its folder structure. No install command, build command, server, or environment variables are required. For GitHub Pages, upload `skyblock/dist` as the Pages artifact. Use HTTPS for the public site.

## Project structure

```text
skyblock/
  build-pack.py             Turns selected resource-pack assets into a browser bundle
  validate.js               Checks the static files and script load order
  dist/                     Static site and deployment root
    index.html
    style.css
    scripts/
      game/                 Island layout, mesh generation, rendering, and interactions
      portfolio/            Projects, skills, education, experience, and contact data
      ui/                   Game menus, books, player appearance, and guided tour
    assets/
      favicon.ico           Browser-tab icon
      visuals/              Screenshots used in this README
      generated/            Compiled resource-pack data
      contacts/             Postal-station icons
      fonts/                Pixel font
      skins/                Player skin
      ui/                   Inventory, map, parchment, HUD, and control sprites
texture-pack/               Optional local source pack, ignored by Git
```

The static site uses the existing bundle in `skyblock/dist/assets/generated/resources.js`. Run this command to regenerate it from a local resource pack you have permission to use.

```bash
python skyblock/build-pack.py --pack texture-pack --output skyblock/dist/assets/generated/resources.js
```

The build command updates the generated bundle. Standalone UI textures, the font, and the skin are served from their own asset folders.

Run the static-file checks with Node.js.

```bash
node skyblock/validate.js
```

## License

The original source code and documentation authored by Manav Dhamecha are available under the MIT License. [LICENSE](LICENSE)

Third-party assets remain subject to their own terms, including the Minecraft textures, models, GUI sprites, and skin, any such assets embedded in the generated resource bundle or visible in screenshots, and the bundled font.

## Credits and asset rights

- **Manav Dhamecha** built the island, browser application, and portfolio. [GitHub](https://github.com/manavdhamecha77) · [LinkedIn](https://www.linkedin.com/in/manavdhamecha/)
- **Truyty** is credited as the template-pack author in the local pack's metadata. [The Default Texture Pack](https://www.curseforge.com/minecraft/texture-packs/default-template-resource-pack-vanilla-minecraft)
- **Mojang and Microsoft** retain rights to the Minecraft name and vanilla assets used here, including textures, models, GUI sprites, and the player skin. [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)

The bundled font identifies itself as **Island Bitmap**. The font file does not supply an author or license notice.

A template pack's listing and attribution do not by themselves grant permission to publish the underlying vanilla assets. The Minecraft EULA restricts redistribution and commercial use of Mojang's content, and the Usage Guidelines describe specific permissions for fan projects. Review both and confirm your rights for the exact files before publicly deploying, redistributing, or commercially using a fork. This includes assets embedded in the generated bundle and standalone assets served with the site. Use original or separately licensed replacements where permission is unclear. [Minecraft EULA](https://www.minecraft.net/en-us/eula) · [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
