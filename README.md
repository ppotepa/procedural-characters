# Procedural Characters

A standalone JavaScript framework for seeded human characters. Sample one face at a point in time, then draw that frame as a layered SVG or a WebGL 2 portrait. The same person can blink, look around, change expression and silently mouth Polish or English text. A separate pixel renderer makes four-direction standing and walking sprites.

## Open the offline studio

Open [studio/index.html](studio/index.html) directly or copy this one file to another folder. It contains the complete Polish-language studio, including the renderers, artwork, CSS and licenses. No build, network connection or server is required.

The top bar selects a person, a cast of four prototypes or 20 generated NPCs, a seed and an FPS setting. Switch tabs with a click, the arrow keys, Home or End. Switching preserves the individual editors and pauses inactive previews. A line you edit and its language follow the session. **Kopiuj link** copies the current tab and cast, plus supported view parameters. The text of the line, playhead and unsaved controls stay local to the session. See the [review and link migration guide in Polish](studio/review.md).

- [**Portret**](studio/index.html#tab=portrait) compares 2D and 3D. Choose a character with the arrows or open the cast gallery. Export the paused pose as JSON or PNG.
- [**Styl 2D**](studio/index.html#tab=styles) compares SVG styles and edits proportions, materials and light. Click a name under A or B to preview it in Mimika. **Tylko wybrana postać** focuses the comparison on the current person.
- [**Mimika**](studio/index.html#tab=expressions) controls expression, gaze and speech.
- [**Dialog**](studio/index.html#tab=conversation) plays the same line in two different relationship contexts and exports sprite sheets with a shared timeline.
- [**Sylwetki**](studio/index.html#tab=walkers) previews four pixel walkers at a time. They share basic appearance traits with portraits and use a separate animation rig.

The SVG portrait stays frontal. WebGL adds camera rotation, a moving jaw, shadow mapping and hair motion. Clothing and hair silhouettes differ between targets. No voice service or external image download is required.

## Choose how much the portrait moves

Open [NPC 14 with the LCD palette](studio/index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=-2&pitch=0&body=0&fx=lcd). Set **Tempo** to **8 FPS**, choose **96** under **PostFX → Rozdzielczość** and press **Animuj**. Use **Ruch** below the timeline to compare these presets.

| Preset | Automatic motion |
| --- | --- |
| Pełny | Original animation, including breathing, small head movements and hair inertia. This is the default. |
| Bez oddechu | Keeps the full performance except for breathing in the torso and head. |
| Retro · dialog | Blinks, subtle glances and occasional turns. Shoulders stay still between gestures. |
| Mruganie + obrót 3D | Blinks and occasional head turns. The frontal SVG shows just the blinks. |
| Tylko mruganie | Blinks only. |
| Bez ruchu | Disables idle motion. Speech, expressions and manual controls remain available. |

Use **Dostosuj** to edit the nine channels. For a subtle breathing cycle, start with **Retro · dialog**, enable **Oddech torsu** at 15% and leave **Głowa przy oddechu** off under **Pozostałe ruchy**. Toggling a channel off remembers its last strength. **Przywróć profil** restores the selected preset. Outside Portret the same **Ruch** selector moves to the top bar next to **Tempo**. The settings follow the current session across tabs. Changing the palette or the walking speed leaves them intact.

At 4–12 FPS, enable **Mrugnięcie na jedną klatkę** to catch short blinks that would fall between samples. A two-second clip may have no scheduled blink. **Do mrugnięcia** and **Do obrotu** pause on the next sampled gesture. **Porównaj z pełnym** shows the original performance at that time. Switch back to inspect the difference, then press **Animuj** to continue.

See the [eight-second comparison on NPC 14 and NPC 02](studio/research/idle-comparison.gif), [measurements and design notes in Polish](studio/research/idle.md) and [player API](studio/portrait-player.md). A sprite sheet records its motion profile and sampling interval. Smooth playback uses continuous sampling and the Portret sheet defaults to 12 FPS.

## Pixel previews and sprite sheets

In **Portret → PostFX**, choose a portrait thumbnail to try one of six looks. Start with [VGA ’92 on NPC 11](studio/index.html#seed=2s6ur5&actor=10&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=vga) for dialogue. The six styles keep the current FPS. **Pixel · 8 FPS** sets a 64 px tile, the Retro palette, Bayer dithering and binary transparency. See the [side-by-side comparison](studio/postfx-preview.png) and [Polish guide with research notes](studio/postfx.md).

Use **Kontur** to sharpen features and reduce dithering at edges. **Uwzględnij głębię 3D** also detects overlapping surfaces using a low-resolution camera depth pass. Toggle **Podgląd FX** to compare with the original. **Zapisz PNG** exports a single processed still or both views side by side.

**Smart dithering** keeps quiet areas such as shoulders stable and gives small features such as glasses priority during palette reduction. Compare [NPC 14 at 8 FPS](studio/postfx-motion.gif) or try [the LCD profile](studio/index.html#seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=-2&pitch=0&body=0&fx=lcd). The **Włącz** switch bypasses both adjustments while retaining their slider values.

The FPS selector is shared by the characters across all five tabs. The browser remembers it where local storage is available. The live preview samples absolute time and can skip intervals on slower hardware. A baked animation renders every selected interval independently of rendering speed.

Choose 2D or 3D as the sheet source, then set the duration or select Cała kwestia during speech or typing. **Generuj spritesheet** samples from time zero with the current expression, static camera and lighting. Temporary manual blinks, turn inertia and camera spin are excluded. The resulting dialog plays the actual atlas and offers transparent PNG and JSON downloads. With a smooth preview the sheet defaults to 12 FPS. A 2 s clip at 8 FPS produces 16 frames spaced 125 ms apart.

**Sylwetki** also exports a transparent PNG and JSON per character. Each row represents a facing, with a standing frame followed by eight walk frames. The metadata includes the foot anchor for each sprite. The walking atlas uses the original body rig, independently of the face camera.

## Embed a portrait

Copy [portrait-player.bundle.js](studio/portrait-player.bundle.js) and its [faces.js license](studio/facesjs.LICENSE) into your project. Give each renderer a separate container.

```html
<div id="flat" style="width:240px"></div>
<div id="solid" style="width:240px"></div>
<script src="portrait-player.bundle.js"></script>
<script>
  const api = ProceduralCharacters;
  const person = api.castFor("garden")[0];
  const scene = api.createScene({mode:"speech", language:"EN", text:"Hello!"});
  const frame = api.sampleFrame(person, scene, 150);
  const flat = api.createPortrait(document.querySelector("#flat"), {person});
  const solid = api.createPortrait(document.querySelector("#solid"), {person, renderer:"webgl"});
  flat.renderFrame(frame);
  solid.renderFrame(frame);
</script>
```

See the [player API](studio/portrait-player.md) for playback, snapshots, teardown and sprite sheets. The package root exports the portrait API as ES modules after a build. The `procedural-characters/pixel` entry exports `renderFrames`, `FACINGS` and `bakeAtlas`.

## Build from the forks

Use Node.js 22.13 or newer and npm. The parent repository pins both source revisions as Git submodules.

```sh
git clone --recurse-submodules https://github.com/ppotepa/procedural-characters.git
cd procedural-characters
npm ci
npm run build
npm test
npm run test:browser
npm run test:idle
npm run audit:portraits
```

For an existing checkout, run `git submodule update --init --recursive` before rebuilding. Set `CHROME_PATH` to a Chromium executable if detection fails. `npm run check` builds and runs the unit and browser suites. Run `npm run test:idle` after building for the additional motion and pixel comparisons. Use `npm run test:idle -- --all-actors --all-fps` to measure all 20 NPCs and compare every cell of a short 2D and 3D sheet at all nine fixed frame rates. The optional audit prints measurements for the two portrait renderers.

[build.mjs](build.mjs) generates the upstream SVG catalog, compiles each fork into a local ES module and builds two deliverables. The portable `studio/index.html` is generated from [studio.template](studio/studio.template), [studio.js](studio/studio.js) and [studio.css](studio/studio.css). Edit the source files and rebuild. The separate `portrait-player.bundle.js` remains available for embedding in games. Edit a fork in its own repository, publish the commit there, then update the corresponding gitlink and rebuild the parent. Keep the offline files in sync with the sources.

## Sources and credits

| Submodule | Upstream | License |
| --- | --- | --- |
| [vendor/facesjs](https://github.com/ppotepa/facesjs) | [faces.js by ZenGM](https://github.com/zengm-games/facesjs) | [Apache 2.0](studio/facesjs.LICENSE) |
| [vendor/pixel-rig](https://github.com/ppotepa/pixel-rig) | [pixel-rig by Rosdyana Kusuma](https://github.com/rosdyana/pixel-rig) | [MIT with Attribution](studio/pixel-rig.LICENSE) |

pixel-rig by Rosdyana Kusuma - https://github.com/rosdyana/pixel-rig

Keep the upstream notices and the required visible credit when redistributing the pixel renderer.

## Portable API and optional Rust backend

The existing player and walking sprite exports remain available. Use the following entry points from within the package or a local installation. Neither requires a browser or generated renderer modules.

```js
import { createScene, sheetPlan } from "procedural-characters/core";
import { processPixels } from "procedural-characters/pixels";

const scene = createScene({ mode: "speech", text: "Dzień dobry" });
const plan = sheetPlan({ duration: scene.duration, fps: 8, size: 96 });
const image = { width: 96, height: 96, data: new Uint8ClampedArray(96 * 96 * 4) };
processPixels(image, { palette: "handheld", dither: "bayer", amount: 72 });
```

The pixel operation updates packed RGBA8 in place. The offline studio embeds a lazy WASM implementation for prepared palettes with Bayer 2×2, Bayer 4×4 or blue noise, and PSX RGB555 with integer strength from 0 to 100. The backend also handles uniform channel levels, Floyd–Steinberg and Atkinson. Palette, uniform-level and PSX modes support contrast, saturation and alpha cutoff in WASM. For guided modes, WASM computes contours and applies feature coverage and depth before quantization. The standalone player also uses JS. No network request or Rust installation is needed for an ordinary build.

To update the embedded binary after editing [the Rust library](rust/src/lib.rs), install Rust 1.88 or later, run `rustup target add wasm32-unknown-unknown`, then `npm run build:wasm` and `npm run check`. The binary in `studio/render/lcd.wasm` and the generated offline HTML travel together. Test native code with `cargo test --manifest-path rust/Cargo.toml`. Run `node tools/bench-lcd.mjs` for the 96 px benchmark including buffer copies.

### Native Rust client

Add `procedural-characters = { path = "../procedural-characters/rust" }` to a Cargo client's dependencies. The crate provides scene sampling, pixel processing, and atlas planning and baking. The CPU renderer consumes PCGE meshes. Generate those meshes with the JavaScript `geometryRecord(frame, options)` export, then decode and render them in Rust. Rendering and atlas baking from PCGE run without a browser or Node.

```sh
node tools/export-geometry.mjs portrait.pcge
cargo run --release --locked --manifest-path rust/Cargo.toml --example render_geometry -- portrait.pcge portrait.ppm --shadows --psx
cargo run --release --locked --manifest-path rust/Cargo.toml --example bake_geometry -- atlas.png portrait.pcge
```

The atlas example accepts one PCGE path per frame. For animation on a shared mesh, sample with `scene` and pass the result to `renderer::View::with_frame`. The renderer returns RGBA, depth and material IDs, which can also feed `postfx::apply`.

Run `npm run check:refactor` for the acceptance suite when Chromium, Cargo, the WASM target and the local baseline Git commit are available. The suite also compares native and WebGL portrait output.

See the [file map](docs/refactor-plan.md) and [review and measurements](docs/refactor-review.md) for boundaries between core, render, display and editor.
