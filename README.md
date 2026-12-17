# Avicii Memorial Museum · 2.2.5

An unofficial, first-person tribute to Tim Bergling (1989–2018). The original artwork, all 25 displays and the Apple Music catalogue remain in place. The main experience now runs in one Three.js / WebGL 2 scene on desktop, phone and tablet. No CDN, hosted SDK, account or backend is required to render the museum.

## 更新现有 GitHub 仓库

当前版本基于 [3201543019/AVICII-MEMORIAL · bbd2ccd](https://github.com/3201543019/AVICII-MEMORIAL/tree/bbd2ccdf3e787abda0fedd7b614570dbf4d42f67)。[下载修改前的原版](https://github.com/3201543019/AVICII-MEMORIAL/archive/bbd2ccdf3e787abda0fedd7b614570dbf4d42f67.zip)。

1. GitHub 上若仍是最初的 bbd2ccd 版，解压后使用 **Update 2.2.5 增量包**；另建仓库或需要完整备份时用 **Museum 2.2.5 完整包**。选一个，不要把两个压缩包一起上传。
2. 先解压。最稳妥的方式是将解压后的内容直接覆盖本地克隆仓库的根目录，然后提交到 `main`。不要删除未变动的文件。若用 GitHub 网页操作，在仓库根目录选择 **Add file → Upload files**，将解压后目录**里面的文件和文件夹**一起拖入，保留目录结构。不要上传 ZIP、套一层文件夹，或把 `site/` 里的内容直接放到仓库根目录。增量包无需替换原有的 `.github/workflows/pages.yml`。
3. **Settings → Pages → Build and deployment → Source** 应为 **GitHub Actions**。原有部署流程会在提交后执行 `npm ci`、测试、重建 `dist/` 并发布。到 **Actions → Deploy museum to GitHub Pages** 查看结果。若当前设置已是 GitHub Actions，无需另行发布。
4. 打开 [项目主页](https://3201543019.github.io/AVICII-MEMORIAL/) 并刷新缓存。入馆后顶部有设置按钮，可切换 Graphics 和 Look sensitivity。
5. 若只做普通静态托管，完整包的 `dist/` 内所有内容可直接作为网站根目录使用，保留自定义域名的 CNAME。不要双击 HTML 用 file:// 打开，浏览器会阻拦模块或模型加载。

如果提交后要回滚，可在 GitHub 回退该次提交或恢复原版。不要覆盖比 bbd2ccd 更新的个人修改，请先比较再合并。此包未更改线上仓库。

## Visit

- **Desktop**: Enter Museum → move with WASD or arrow keys. Hold Shift to walk faster. Mouse look in pointer-lock mode; drag to look if lock is unavailable. Esc releases the pointer, stops the current preview or exits according to your current state. Click an empty area to resume mouse lock.
- **Touch**: hold or drag the lower-left direction pad; swipe the right half with your other hand. Both fingers work at the same time. Tap the play symbol on the artwork or the Play cue. Portrait and landscape use the same scene.
- **Music**: lining up the white reticle only highlights the button. Click the highlighted play button to play or pause. Collection lists all 25 displays; select the title to visit without playback, or its separate play button to listen. The player includes a track list, skip, previous, seek, pause, mute, stop and Apple Music links.
- **Shortcuts**: C collection, G settings, P track list while listening, M sound, F fullscreen where supported. Press E or click the illuminated wall switch behind the five stands to open the hidden room. There is a second switch inside. The sliding leaves stop short of the visitor.
- **Graphics**: Auto starts at Medium on touch devices or High on desktop. It adjusts pixel density, then changes tiers if sustained frame times warrant it. Low omits the mirrored render pass, uses a simpler light treatment and keeps the smaller sculpture mesh. Medium and High use a reduced-size reflection pass and can load the original detailed sculpture. Look sensitivity and quality persist in local storage where available. Reduced-motion preferences stop the floating artwork and sculpture animation.
- **Compatibility**: use the link in Settings or on the WebGL error notice. `fallback.html?mobile=1` retains the original lightweight Canvas route. The old renderer does not boot alongside WebGL. No music is bundled. Apple preview URLs can change, expire or be unavailable on a network, in a region or on a codec-limited device. Select the current track for its Apple Music link if a preview fails.

## New in 2.2.5

- **默认开声音**：第一次访问显示 Sound on，点击 Enter Museum 后才会启动馆内轻声环境音，不会自动播放 Avicii 曲目。主展馆和兼容模式一致。你可以随时关闭声音；浏览器会在本地记住选择。关闭或切换曲目不会擅自改动静音。

## New in 2.2.4

- **铭牌版式和纪念文更新**：蓝房铭牌、Collection 阅读入口和兼容版独立阅读页都使用同样的深色面板、居中层级和细分隔线。正文按参考图顺序呈现七条留言和图中的署名，不再显示先前的两段个人文字。小屏可在弹窗内滚动，关闭按钮保持可见，再次打开回到顶部，阅读不打断音乐。

## New in 2.2.2

- **主厅更好走**：Levels 沿中轴向入口前移半米（场景尺度），侧边四个展台略向外、向后错开。走到中央展台前，向左或向右一步即可绕到后面；展台仍然有碰撞，不是从正中穿过。
- **中央五首的专属灯光**：实际播放预览且身处主厅时，周边的馆灯会渐暗，通道和出口仍保留照明。Dear Boy 是交错的靛蓝/薰衣草紫光柱；Waiting for Love 用封面里的珊瑚红、橙、紫、蓝、薄荷绿缓慢轮换；Levels 用与展馆常设灯完全相同的暖金光柱，同时保留一次金色波纹；Without You 用青绿薄荷潮汐；A Sky Full of Stars 是纯白的交错光柱。光柱从天花板射下，地板上有对应光斑。暂停、结束或离开主厅，馆灯恢复。启用“减少动态效果”后，光柱停在固定位置，Levels 的波纹改为短暂静态暖光，光柱也保持静止。低画质保留八根光柱，中/高画质十二根。
- **蓝房记得你听过的歌**：成功开始播放后，展廊仍会留下小光痕；蓝房不再显示抽象星点，而是按首次播放顺序写出曲目名称，重复播放不会多记。石雕两侧的屏最多同时显示八首；点屏或按 E 能看完整名单。没有播放记录也能进入蓝房。记录仅存在本标签页会话，刷新保留，不上传；如果浏览器禁用会话存储，则只留在当前页面。兼容模式保留原布局和阅读入口，但不渲染新灯光和蓝房歌名屏。

- **蓝房铭牌**：柜子底部有一块小铭牌。用准星对准后点击、轻触或按 E 阅读，点击关闭或按 Esc 返回，不会打断正在播放的曲目。也可从 Collection 的 “Read the dedication” 直接阅读；兼容模式的欢迎页提供纯 HTML 版本。

## Run, test and deploy

Use Node.js 20+ (the included Pages workflow uses Node 22). In the directory containing `package.json`:

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --base /AVICII-MEMORIAL
```

Open http://127.0.0.1:4173/AVICII-MEMORIAL/ . For source development run `npm run dev -- --host 127.0.0.1` and open http://127.0.0.1:4173/ . The build replaces `dist/` with a clean copy of `site/` plus `.nojekyll`. Do not edit generated files directly. New repositories need the hidden `.github/workflows/pages.yml` file from the full ZIP. Keep it under that exact path. The deployment branch is `main`.

Optional end-to-end test (not needed by the deployed site or CI):

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
node tests/browser.cjs desktop
node tests/browser.cjs mobile
node tests/listening-browser.cjs desktop
node tests/listening-browser.cjs mobile
node tests/concert-browser.cjs desktop
node tests/concert-browser.cjs mobile
node tests/walk-browser.cjs desktop
node tests/walk-browser.cjs mobile
node tests/dedication-browser.cjs desktop
node tests/dedication-browser.cjs mobile
node tests/sound-browser.cjs desktop
node tests/sound-browser.cjs mobile
node tests/sound-browser.cjs fallback
```

The browser suite launches the preview on loopback ports 4455/4456 and substitutes a silent WAV for remote audio to isolate player behavior. Tests use the `?test` URL flag to access local-only scene pose and statistics from the browser console. For a live frame-time overlay, append `?stats` to the normal URL. See [TEST-REPORT.md](TEST-REPORT.md) for observed results and limitations.

## What changed

| Path | Responsibility |
| --- | --- |
| `site/index.html`, `app.js`, `exhibit.css` | Original welcome screen and HTML player; input, dialogs, settings, fallback and context-loss handling |
| `site/engine.js` | Dynamic engine import on entry, perspective camera, ray tests, quality adaptation, visibility, lazy art and mesh caches, disposal |
| `site/layout.js` | World coordinates, collision substeps, five oriented plinths, door interlock and movement |
| `site/architecture.js` | Reception, memorial panel, corridor and main hall, animated wall, blue room, glass cabinet and fixtures |
| `site/materials.js` | PBR surfaces, procedural stone, brushed-metal texture, environment map, projected light and floor shader |
| `site/listen.js`, `site/listening-effects.js` | Local listening history, corridor inlays and one-shot Levels lights |
| `site/show-cues.js`, `site/concert-lights.js`, `site/song-panels.js` | Playback-scoped cues, batched ceiling columns and floor pools, and the blue-room song-title panels |
| `site/catalog.js`, `covers/`, `stone.bin` | Unmodified original content |
| `site/vendor/` | Three.js r180 ES modules, local examples and MIT license |
| `tools/atlas.cjs`, `tools/mesh-lod.py` | Optional regeneration of the prebuilt cover atlas and low-detail mesh, using Sharp and NumPy respectively |

The distant cover atlas is replaced by the original files as the viewer approaches. At most two cover decodes start concurrently; individual GPU textures are capped at 512 px on touch devices or 768 px on desktop. The cache targets 12/21 entries and evicts distant images after a short grace period. Shared geometry and materials, instanced trim and lights, frustum culling and near/far corridor groups limit work. The hidden chamber and its sculpture load on demand. The original 57,062-vertex sculpture steps down to 5,946 vertices at distance or on Low. Render resolution is capped independently of device pixel ratio. Returning to the entrance disposes the renderer and its scene resources.

Lighting combines directional, hemisphere and proximity lighting, a generated environment, rough planar reflections and baked-style light gradients. The atmospheric shafts, bloom halos and contact shadows are inexpensive authored approximations, not a full volumetric simulation, path tracer or screen-space ambient-occlusion pass.

## Attribution

This is an unofficial fan memorial. Artist names, marks, artwork and recordings remain the property of their respective rights holders. This package grants no third-party redistribution rights. Review permissions and provider terms before publishing artwork or preview links. Three.js is distributed under the included [MIT license](site/vendor/THREE-LICENSE.txt).
