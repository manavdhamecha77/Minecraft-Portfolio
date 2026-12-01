# Minecraft Skyblock Portfolio

A browser-based, Minecraft-inspired portfolio set on a handcrafted floating island. The application is built with vanilla JavaScript and WebGL and is served as a static site.

## Deploy

Deploy the contents of `skyblock/dist/` to any static hosting provider. The folder contains `index.html`, the game scripts and styles, and the compiled resource pack. There is no framework build command, backend, or environment variable to configure.

For complete step-by-step instructions, including a Vercel setup, see [deployment.md](deployment.md).

For a Git-connected deployment, use these settings:

| Setting | Value |
| --- | --- |
| Project/root directory | Repository root |
| Build command | Leave blank / none |
| Output or publish directory | `skyblock/dist` |
| Install command | None |

These settings work with static hosting such as Netlify, Vercel, and Cloudflare Pages. Alternatively, upload the files inside `skyblock/dist/` to your host's web root. Make sure the host serves `index.html` and the stylesheet, scripts, and assets with their directory structure intact. Use HTTPS in production for browser pointer-lock support.

### GitHub Pages

GitHub Pages needs a deployment workflow to publish a subdirectory. Configure the workflow to upload `skyblock/dist/` as the Pages artifact, then enable Pages for that workflow in the repository settings. Do not publish the repository root; the app entry point is `skyblock/dist/index.html`.

## Run locally

From the repository root, start a static server:

```powershell
py -m http.server 8000 --directory skyblock/dist
```

Then open <http://localhost:8000>. Opening `index.html` directly as a `file://` URL is not supported; use a local HTTP server.

## Rebuild the bundled resource pack (optional)

The compiled pack is already included at `skyblock/dist/assets/generated/resources.js`. If you change the supplied pack in `texture-pack/`, regenerate the bundle from the repository root:

```powershell
py skyblock/build-pack.py --pack texture-pack --output skyblock/dist/assets/generated/resources.js
```

Commit the updated `resources.js` along with the changed pack assets before deploying. Python 3.9 or newer is recommended.

## Controls

- **W/A/S/D** — Move
- **Mouse** — Look around
- **Space** — Jump
- **Shift** — Sneak
- **Ctrl** — Sprint
- **Right-click** — Interact with designated world objects
- **E** — Inventory
- **Escape** — Close the current interface or open the game menu
- **1–9 / mouse wheel** — Select a hotbar slot

Touch controls are available on supported mobile layouts. The world is read-only; visitors cannot break or place blocks. Falling into the void returns the player to spawn.

## Project structure

```text
skyblock/
  build-pack.py       Resource-pack bundle generator
  validate.js         Project validation script
  dist/               Static application and deployment root
    index.html
    style.css
    scripts/
      game/           World layout, geometry, and game loop
      portfolio/      Portfolio content
      ui/             Interface and player appearance
    assets/
      generated/      Compiled resource pack
      contacts/      Contact icons
      fonts/
      skins/
      ui/             Backgrounds, controls, HUD, and item sprites
texture-pack/         Supplied Minecraft resource pack
```

## Validation

Run the repository's validation script from the repository root:

```powershell
node skyblock/validate.js
```

## Notes

- The deployed application is static and loads its bundled assets locally; it does not require CORS configuration or a database.
- Review the supplied resource pack's license and applicable Minecraft asset terms before redistributing or using the site commercially. The app's code and bundled game assets may have different licensing terms.
