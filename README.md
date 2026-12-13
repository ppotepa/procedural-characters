# Procedural Characters

A standalone JavaScript framework for seeded human characters. Sample one face at a point in time, then draw that frame as a layered SVG or a WebGL 2 portrait. The same person can blink, look around, change expression and silently mouth Polish or English text. A separate pixel renderer makes four-direction standing and walking sprites.

## Open the offline studio

Open [studio/sculpt.html](studio/sculpt.html) from a local checkout. The browser bundles are checked in, so the five Polish-language tools run without a server or package installation.

- **Portret** compares 2D and 3D. Choose a character with the arrows or open the cast gallery. Export the paused pose as JSON or PNG.
- **Styl** compares two SVG styles and edits proportions, materials and light.
- **Mimika** controls expression, gaze and speech.
- **Dialog** plays the same line in two different relationship contexts and exports sprite sheets with a shared timeline.
- **Sylwetki** previews four pixel walkers. They share basic appearance traits with portraits and use a separate animation rig.

The SVG portrait stays frontal. WebGL adds camera rotation, a moving jaw, shadow mapping and hair motion. Clothing and hair silhouettes differ between targets. No voice service or external image download is required.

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
npm run audit:portraits
```

For an existing checkout, run `git submodule update --init --recursive` before rebuilding. Set `CHROME_PATH` to a Chromium executable if detection fails. `npm run check` builds and runs both test suites. The optional audit prints measurements for the two portrait renderers.

[build.mjs](build.mjs) generates the upstream SVG catalog, compiles each fork into a local ES module and bundles the three browser entry points. Edit a fork in its own repository, publish the commit there, then update the corresponding gitlink and rebuild the parent. Keep the offline bundles in sync with the sources.

## Sources and credits

| Submodule | Upstream | License |
| --- | --- | --- |
| [vendor/facesjs](https://github.com/ppotepa/facesjs) | [faces.js by ZenGM](https://github.com/zengm-games/facesjs) | [Apache 2.0](studio/facesjs.LICENSE) |
| [vendor/pixel-rig](https://github.com/ppotepa/pixel-rig) | [pixel-rig by Rosdyana Kusuma](https://github.com/rosdyana/pixel-rig) | [MIT with Attribution](studio/pixel-rig.LICENSE) |

pixel-rig by Rosdyana Kusuma - https://github.com/rosdyana/pixel-rig

Keep the upstream notices and the required visible credit when redistributing the pixel renderer.
