# Avicii Memorial Museum

A futuristic first-person interactive fan memorial to Tim Bergling (1989–2018).

This mobile and desktop edition (1.1.0) builds on the standalone export of the museum's version 3 (source commit `01be9a8e83af40e6bf77df5ec35b5ee95dae23fb`). It retains the original artwork, gallery layout, sculpture, lighting, and music catalog. No account integration, platform SDK, secret, or hosted backend is required.

## Updating an existing GitHub Pages site

Extract the ZIP and open the `avicii-memorial-museum` folder. Use the layout that matches your existing repository:

- **Project with `site/` and `package.json`:** Open **Add file → Upload files** at the repository root. Upload the updated `site/`, `tests/`, `package.json`, `package-lock.json`, and `README.md` together. Keep your existing `.github/workflows/pages.yml`. Commit to `main` and check the Pages job under **Actions**. The workflow builds the site from source. The old test suite expects automatic playback and must be updated too.
- **Static site with `index.html` in the publishing folder:** Upload the **contents** of `dist/` into that same folder, replacing the old files. Keep any custom `CNAME` in place. Do not nest the site under an extra folder.

Do not upload the ZIP itself. For a new repository, see GitHub Pages deployment below.

## Quick start

Install Node.js 20 or newer (Node 22 recommended). From a terminal in this project folder:

```sh
npm ci
npm run dev
```

Open http://localhost:4173/ to enter the museum. Use a local HTTP server; opening the HTML directly as a file can prevent the sculpture's binary mesh from loading.

There are no third-party JavaScript dependencies. Node is only used for development, validation and copying the static production files. Visitors need a modern web browser with CSS 3D transforms and canvas support. A WebGL 2 renderer is used when available; the existing canvas software renderer is the fallback. System fonts are used.

## Controls

| Input | Action |
| --- | --- |
| Enter Museum | Begin in the foyer |
| W / A / S / D | Move forward / left / backward / right |
| Mouse | Look around and aim the central white dot |
| Shift | Move faster |
| Arrow keys | Move or turn using the keyboard |
| Aim at a play icon | Highlight it without starting or changing music |
| Click while the white dot is on a play icon | Play or pause the targeted preview |
| Touch: hold or slide on the lower-left direction pad | Walk or strafe, including diagonally |
| Touch: swipe on the right half | Turn or tilt the view, even while moving |
| Touch: tap the visible play icon or the Play / Pause button when aimed | Play or pause the preview. A swipe is not a tap |
| Touch: tap the door switch or the Tap prompt | Open or close the sliding wall |
| Aim at the wall switch and click (or E) | Open or close the sliding wall |
| Esc | Release the mouse pointer; click Resume to recapture it |
| C | Browse the collection, jump to an exhibit, or play tracks |
| M | Toggle sound |
| P | Open the active exhibit's track list |
| Space | Play or pause the active preview while exploring |
| F | Toggle fullscreen |

Mouse, touch, and keyboard turning sensitivity are 20% lower than in the original export. Walking speed is unchanged. The camera updates at most once per animation frame. In touch mode, floating artwork updates at about 30 fps or less to reduce work while looking around.

The hallway contains 20 releases (10 on each side) and the central room has five featured stands, with Levels in the middle. The closed memorial wall splits into two sliding leaves and reveals a blue sculpture room. There is also a switch inside that room.

## Production build

```sh
npm test
npm run build
npm run preview
```

The static output is `dist/`. It contains only browser-ready files and a `.nojekyll` marker, with no runtime build or framework required. A built copy is provided in the ZIP for immediate static hosting; it can always be recreated from `site/`.

To test hosting beneath a repository path instead of the domain root:

```sh
npm run preview -- --base /avicii-memorial-museum/
```

Open http://localhost:4173/avicii-memorial-museum/ (including the trailing slash).

To use another port, append `-- --port 8080` to the dev or preview command. Stop the server with Ctrl+C.

## GitHub Pages deployment

1. Create a repository on GitHub, such as `avicii-memorial-museum`, with the default branch named `main`.
2. Extract the ZIP, then put the contents of the `avicii-memorial-museum` folder into the root of the repository. Include the hidden `.github/` directory and `.gitignore`.
3. In the repository's **Settings → Pages**, set the build and deployment source to **GitHub Actions**.
4. Under **Actions**, run **Deploy museum to GitHub Pages** (or push a commit to `main`). The supplied workflow installs the locked dependencies, runs the tests, builds `dist/`, uploads it and deploys it.
5. Open the Pages URL shown on the workflow's successful deployment, typically `https://YOUR-USERNAME.github.io/avicii-memorial-museum/`.

For command-line Git, after extracting and creating an empty GitHub repository:

```sh
git init
git add .
git commit -m "Initial museum export"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/avicii-memorial-museum.git
git push -u origin main
```

If Pages was not enabled before the first push, enable it and run the workflow again. The workflow requires GitHub Pages to be enabled and the repository to be eligible for it. Follow the hosting settings for your account. For a custom domain, configure the domain in Pages settings.

The code uses relative paths for all local scripts, styles, images and the mesh. No fixed repository name, absolute asset base, special redirect or routing rule is needed. For another static host, publish the contents of `dist/` with `index.html` at the host's document root. No GitHub repository or deployment has been created by this export.

Official GitHub documentation:
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

## Project structure

- `site/index.html` — Entry screen, exhibition interface, player and controls.
- `site/style.css`, `extension.css`, `gallery.css` — Architecture, light effects and presentation.
- `site/dust.js` — Animated entrance background.
- `site/catalog.js` — 25 exhibits and 47 distinct Apple Music audio previews.
- `site/gallery.js` — Foyer, hallway, plinths, floating covers and collision boundaries.
- `site/room.js` — Door, switches, reactive light effects and the secret sculpture room.
- `site/museum.js` — Camera, navigation, selection, player and collection.
- `site/stone.js` and `site/stone.bin` — Mesh rendering and complete prebuilt sculpture asset.
- `site/covers/`, `site/*.svg`, `site/grain.png` — Original local visual assets.
- `scripts/` — Native Node build and preview commands.
- `tests/` — Automated source, asset, scene geometry and interaction checks.
- `tools/carve.py` — Original sculpture generation source (output path updated to the portable source directory).
- `.github/workflows/pages.yml` — Automated GitHub Pages deployment.

## External content and music

The gallery's visuals are local assets included in the archive. The audio player streams the existing 47 distinct short preview URLs from `audio-ssl.itunes.apple.com`. The associated Apple Music links point to `music.apple.com`. No full songs, audio files, Apple Music login, API key, or subscription service are bundled.

Preview links may change, expire, be restricted by region, or be unavailable on particular networks (including in mainland China). Hosting independently does not guarantee access to those audio services. If a track is unavailable, the existing player exposes an unavailable state and its details link. Starting a preview requires user input. Simply looking at a play icon will never start a preview.

The project is an unofficial fan memorial. Artist names, trademarks, album art, and commercial recordings retain their existing rights. No third-party redistribution license is granted by this ZIP. Review permissions and provider terms before publishing the included artwork or preview links publicly. The original audio URLs are preserved so they can be maintained in `site/catalog.js`.

## Optional sculpture regeneration

The mesh is included, so Python is not required for use or hosting. If you intend to edit the sculpture generator, install Python 3 and its scientific packages in a separate virtual environment:

```sh
python -m pip install -r tools/requirements.txt
python tools/carve.py
npm run build
```

Generating the mesh can require significant memory. The prebuilt mesh is the one from the published project; regeneration may differ with library versions.

## Verification

Run `npm run check` to execute the automated tests and rebuild the site. The tests cover assets and previews, exhibit layout, proximity lighting, the sculpture, door switches and collision, aiming without autoplay, intentional clicks and taps, drag cancellation, and simultaneous movement and camera gestures.

Chrome checks included desktop playback and phone- and tablet-sized layouts in portrait and landscape, with touch controls enabled. Physical iPhone and iPad hardware, mobile Safari performance, live GitHub deployment and regional access to Apple audio have not been verified for this update.
