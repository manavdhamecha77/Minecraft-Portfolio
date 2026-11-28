# Deploy the Minecraft Portfolio

This project is a static browser app. The deployable site is already built and lives in `skyblock/dist/`; it does not need Node, a framework build, a database, or a server process. The simplest Git-based deployment is Vercel.

## Before deploying

1. Preview the app locally from the repository root:

   ```powershell
   py -m http.server 8000 --directory skyblock/dist
   ```

2. Open <http://localhost:8000> and check that the title screen loads and you can enter the world.
3. If you changed the supplied resource pack, rebuild its bundle first (see [Updating the resource pack](#updating-the-resource-pack)).
4. Check `git status` and commit the changes you intend to publish. Push that commit to the GitHub, GitLab, or Bitbucket repository you will connect to hosting.

## Deploy with Vercel

1. Sign in to Vercel and choose **Add New > Project**.
2. Import the Git repository containing this project. If asked, grant Vercel access to that repository.
3. Configure the project:

   | Setting | Value |
   | --- | --- |
   | Framework Preset | **Other** |
   | Root Directory | Repository root (leave the default) |
   | Build Command | Leave blank; no build is needed |
   | Output Directory | `skyblock/dist` |
   | Install Command | None / leave blank |

4. Choose **Deploy** and wait for the deployment to finish.
5. Open the generated `*.vercel.app` URL. Confirm the title screen appears, enter the world, and try a portfolio interaction.
6. To publish later changes, commit and push them to the production branch selected in Vercel. Vercel will create a new deployment automatically. Preview deployments are created for other branches or pull requests when enabled.

The important setting is the output directory: it must be `skyblock/dist`, because that is where `index.html`, the game scripts, styles, UI assets, and `resources.js` are located. Do not set the output directory to the repository root or to `skyblock`.

## Add a custom domain (optional)

1. In the Vercel project, open **Settings > Domains** and add your domain.
2. Follow the DNS records Vercel displays at your domain registrar.
3. Wait for DNS verification and HTTPS certificate provisioning, then open the domain and test the game again.

Use HTTPS for the live site. Browsers require a secure context for pointer lock, which provides the first-person mouse-look controls.

## Alternative static hosts

The same files can be deployed to Netlify, Cloudflare Pages, or another static host. Connect the repository and use:

- Build command: none / blank
- Publish or output directory: `skyblock/dist`
- Root or base directory: repository root

For manual hosting, upload the **contents** of `skyblock/dist/` to the host's site root. Keep the relative directory structure intact, including `ui/` and its files.

GitHub Pages can also host the project, but because the site is in a subdirectory, configure a Pages workflow to publish `skyblock/dist/` as the Pages artifact. Publishing the repository root will not work.

## Updating the resource pack

The checked-in `skyblock/dist/resources.js` is the compiled resource bundle served by the site. If you edit the local pack under `texture-pack/`, regenerate the bundle from the repository root:

```powershell
py skyblock/build-pack.py --pack texture-pack --output skyblock/dist/resources.js
```

Commit the regenerated `resources.js` and your intended pack changes, then push them to the connected repository to deploy. Python 3.9 or newer is recommended for the optional rebuild. A normal deployment does not run this command.

## If the deployed page is blank

1. Confirm the host's output/publish directory is exactly `skyblock/dist`.
2. Open the deployed page's browser developer tools and check the Console and Network tabs for missing files or script errors.
3. Confirm `index.html`, `resources.js`, `game.js`, `interface.js`, `appearance.js`, and `ui/` were uploaded together.
4. If you recently changed filenames or asset paths, test with the local HTTP server before redeploying.

## Asset licensing

The portfolio code and the bundled Minecraft resource-pack assets may have different licensing terms. Review the supplied pack's license and applicable Minecraft asset terms before making the site public or using it commercially.
