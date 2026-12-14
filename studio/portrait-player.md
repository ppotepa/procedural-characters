# Embedded portrait player

Open [the Dialog tab](index.html#tab=conversation&seed=2s6ur5&actor=0) from disk. The two portraits share one seeded identity, light, text and scene clock. Their relationship settings differ. Change the cast seed and zero-based actor slot to try another person. The page uses synthetic settings, independent of game saves, the model server and hidden character state.

## One frame in two targets

Use the local portrait-player.bundle.js script. A connected div for each target is enough. Create the person once. Use a single application clock and pass the same frame to both renderers.

```js
const api = ProceduralCharacters;
const person = api.personById(api.castFor("2s6ur5"), "2s6ur5/0");
const scene = api.createScene({mode:"speech", text:"Mamo, mam pomysł!", mood:"Ciepło"});
const svg = api.createPortrait(document.querySelector("#flat"), {person});
const webgl = api.createPortrait(document.querySelector("#solid"), {person, renderer:"webgl"});
const frame = api.sampleFrame(person, scene, 150);
svg.renderFrame(frame);
webgl.renderFrame(frame);
```

To render continuously, sample at the requested time in milliseconds and call both renderFrame functions with playing=true. A direct renderFrame displays the supplied data without changing the configured scene. For baked animation, call setScene with the same settings on each player before bake. WebGL needs a WebGL 2 context. The two pages in this experiment use one-shot scenes in the player and explicit looping in the pose lab. Setting loop=true repeats only the active timeline. Muting speech keeps the rest of the pose.

## Saving scenes and frames

`saveScene(settings)` returns a JSON-compatible record with `version: 1` and an authored `scene` object. Both `createScene(record)` and `player.setScene(record)` accept this record and rebuild the activity cues and duration. Both still accept flat settings objects.

```js
const json = JSON.stringify(api.saveScene({mode:"speech", text:"Dzień dobry!"}));
const scene = api.createScene(JSON.parse(json));
const frame = api.sampleFrame(person, scene, 160, {stepMs:125});
const record = api.saveFrame(frame, {stepMs:125, view:{yaw:15}});
const restored = api.loadFrame(JSON.parse(JSON.stringify(record)));
const replay = api.createPortrait(document.querySelector("#replay"), {
  person: restored.person, renderer:"webgl", view:restored.view
});
replay.renderFrame(restored);
```

Frame records carry `version: 1`, `person`, `timeMs` and `pose` at the top level. Optional fields carry the view, sampling step, idle profile, PostFX and retro settings. `loadFrame` also accepts legacy frame records with the same required fields and no version. Both loaders reject unsupported versions.

Klatka JSON on the Portret tab exports a trusted local snapshot. Parse it with JSON.parse, pass its person and optional view to createPortrait, then pass the parsed object to renderFrame. Retain the same object while drawing it. Treat imported data as read-only. View contains camera, materials and layer choices. Both targets accept azimuth and elevation in degrees, fill as a fraction and shadows as a boolean. SVG uses a frontal height field with a shallow forward component for grazing rays and fades the key behind the face. Its shadow switch controls the local nasal shadow. WebGL tests the whole mesh. Crops, highlights, contrast and style controls remain target specific. The SVG stays frontal during camera rotation. The low-level svgTarget(host) and webglTarget(canvas) also accept the same frame plus view as arguments to the function they return. Call dispose on the WebGL drawing function when retiring its canvas.

## Use in a local browser game

Include `portrait-player.bundle.js` once. The bundle contains both portrait renderers, the four authored prototypes and the face drawing dependency. The game supplies an empty, visible, connected element and a clock. No server, network, PNG input or automatic animation loop is required.

```html
<div id="portrait" style="width:192px;height:192px"></div>
<script src="portrait-player.bundle.js"></script>
<script>
  const person = ProceduralCharacters.createPortrait(document.querySelector("#portrait"), {
    seed: "2s6ur5", index: 0, style: "natural", light: "window"
  });
  const duration = person.setScene({
    mood: "Ciepło", reaction: "Powitanie", reactionAt: 300,
    mode: "speech", activityAt: 680, text: "Good to see you!", language: "EN",
    trust: 90, close: 80, mask: 8
  });
  const start = performance.now();
  function draw(now) {
    const elapsed = Math.max(0, now - start);
    person.render(elapsed, elapsed < duration);
    if (elapsed < duration) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
</script>
```

- `createPortrait(target, options)` creates a live face. Select renderer `svg` (default) or `webgl`. The latter creates a square canvas in the host. Pass a resolved person to bypass seed and index. Omit the seed for the four authored actors (0–3). A nonempty string gives the gallery of 20 actors (0–19). A style is a preset key or the complete object exported by the Studio. Available keys are listed in `ProceduralCharacters.options`. Mood and reaction keys use Polish labels in both text languages.
- `setScene(settings)` replaces the scene and returns its action duration in milliseconds, excluding idle time. Time starts at zero. A scene can have a sustained mood, one transient reaction and a text activity. Mode is `idle`, `speech` or `typing`. Speech follows spelling and punctuation. It has no audio input or speech synthesis. Choose idle motion with `idleProfile`. Setting `idle: false` overrides the profile and suppresses idle motion. Energy, stress, intensity, trust, close and mask range from 0 to 100. The host chooses how to map narrative state to these controls.
- `render(timeMs, playing, {stepMs})` samples an absolute time in the scene. The second argument enables the live relief canvas. Omit it for a frozen SVG frame. For a fixed rate, pass the sampled time and a step of `1000 / fps`. The default step of zero samples continuous motion. `sampleFrame(person, scene, timeMs, {stepMs})` accepts the same step. Seeking does not consume random values. The last speech cue returns to the resting expression. For continuous idle motion keep advancing time beyond the action.
- `setLight(key)` changes illumination. `snapshot()` returns a self-contained SVG string with embedded relief or a PNG data URL for WebGL. `destroy()` detaches the portrait. The host owns animation cancellation.
- `await person.bake({duration, size:128, frames:64})` returns a PNG Blob as `png` and a JSON-compatible `meta` object. The renderer uses an isolated rig, so the preview can keep playing. The host should wait for one export to finish before starting another. Use a positive duration, 1–1200 frames, 16–512 pixels per square frame and at most 4096 pixels per sheet side.

## Idle motion

The default `full` profile retains the original idle motion. Other profiles are `noBreath`, `retro`, `turns`, `eyes` and `still`. Pass a profile key to `createScene` or `setScene`, or supply partial overrides with `{preset:"retro", weights:{breath:.15}, spacing:2, snap:true}`. Weights range from 0 to 1. Spacing of 1, 2 or 3 controls the frequency of idle gestures. At fixed rates from 4 to 12 FPS, `snap` places short accents on a sampled frame. `ProceduralCharacters.idleProfiles` and `ProceduralCharacters.idleChannels` list the keys and Polish labels. `normalizeIdle` returns the complete, immutable profile.

## PostFX

Use the same settings for each actor. A positive integer `fps` from 1 to 60 overrides the requested frame count. Time sampling uses the absolute clock, so delayed renders skip ahead without shifting later cues.

```js
const {size, fx} = ProceduralCharacters.fxProfiles.vga;
const {png,meta} = await person.bake({duration:2000, fps:8, size, fx});
```

`fxProfiles` contains `vga`, `amiga`, `psx`, `neon`, `lcd` and `ink`. Each has a Polish name and hint, a pixel size and an FX object. Copy settings with `{...fx, edges:50}` to override a value. The sheet stores the effective FX and idle profile. To preview the same timing at 8 FPS, call `render(ProceduralCharacters.frameTime(timeMs, 8), true, {stepMs:125})`.

| FX option | Values and effect |
| --- | --- |
| `palette` | `none`, `vga`, `amiga`, `neon`, `ink`, `retro`, `dusk`, `handheld` or `mono`. A named palette takes precedence over `levels`. |
| `levels` | Levels per channel. Zero preserves full color without dithering. Dithering alone selects six levels. |
| `dither` | `none`, `bayer2` (2 × 2), `bayer` (4 × 4), `blue` (fixed 32 × 32 blue noise), `floyd`, `atkinson` or `psx`. The last mode always uses RGB555 and its own 4 × 4 matrix, overriding the palette and levels. |
| `amount` | 0–100. Zero keeps quantization and disables the pattern or error diffusion. |
| `contrast`, `saturation` | −100 to 100 each. |
| `edges`, `depth` | Edge strength 0–100 and an optional boolean. A nonzero strength sharpens fine detail and reduces dithering along edges. With `depth:true`, WebGL baking also uses camera Z. |
| `stability` | 0–100. Reuse colors from a rendered resting pose in visually stable areas. Cloth tolerates more change than skin. Eyes, frames and mouth bypass the hold. |
| `features` | 0–100. Use supersampled visible surface coverage to emphasize glasses, eyelids, pupils, brows, nostrils, lips and hair boundaries before palette reduction. |
| `alpha` | Zero preserves coverage. 1–255 thresholds coverage to transparent or opaque. |

The studio and `person.bake` supply the geometry and rest pose for both Smart dithering options. Each defaults to zero when omitted. Set both to zero to skip the semantic pass. The original pose and timeline stay unchanged. A reference image is cached per drawing target and rebuilt when the actor, view or FX settings change.

`ProceduralCharacters.processPixels(imageData, fx, depth)` mutates a single tile. Each tile has its own pattern origin and error buffers. The optional third argument holds one linear model Z per pixel, top row first, with larger values toward the viewer and NaN for background. After a draw, `webglTarget(canvas)`'s drawing function provides `readDepth(size)` for a square tile. SVG and calls without depth use luminance and alpha edges. A stand-alone RGBA tile lacks the rig data for Smart dithering.

### Guide buffers

After drawing a WebGL frame, `draw.readGuide(size, samples, {depth, kinds})` returns the requested planes. Both default to enabled. Set a plane to `false` to skip decoding it.

- `depth` is a `Float32Array` of `size * size` entries. Odd sample counts place the depth sample at the output pixel centre.
- `kinds` is a `Uint8Array` of `(size * samples) ** 2` entries. Each entry uses the index in the [shared material manifest](../rust/material-ids.json). Both planes start at the top-left corner and run left to right, one row at a time.
- `svgTarget(host).guide(side)` returns a serialised material map after an SVG draw. Rasterise it at `side = size * samples` and decode the blue channel as `Math.round(blue / 12)` to obtain the same material plane. SVG guides provide material IDs only. Use RGBA alpha from the sprite for transparency.

`featureMap(kinds, size, samples)` from `procedural-characters/core` reduces the material plane to tile-sized `ink`, `lift` and `regions` arrays. Pass that result as the optional fourth argument to `processPixels` to apply feature protection. Keep the image, depth and material plane aligned with the same frame and crop.

## Reading an exported sheet

Use `meta.duration` in milliseconds and `meta.frames.length` for playback. Read each entry as `{x,y,time,duration}`. Coordinates start at the top left. Times are milliseconds. `meta.interval` gives the sampling step, including when the sheet is requested by frame count. The final frame can be shorter than this interval. `meta.idleProfile` records the effective profile used for the whole export. The square side is `meta.size`. The transparent PNG is packed in rows with `meta.columns` and `meta.rows`. A partial last row remains transparent. For a finite scene, stop on the last frame. Repeating the sheet restarts both the activity and the idle cycle.

```js
const i = Math.min(meta.frames.length - 1,
  Math.floor(Math.max(0, elapsedMs) * meta.fps / 1000));
const {x, y} = meta.frames[i];
ctx.clearRect(0, 0, 128, 128);
ctx.drawImage(image, x, y, meta.size, meta.size, 0, 0, 128, 128);
```

The example page offers 16, 64 or 144 frames and 64, 128 or 256 pixels. Choose the active relationship before exporting. Press the play-text button after editing a phrase. Rebuilding the preview or changing export settings invalidates older links. The standalone player bundles faces.js, see [facesjs.LICENSE](facesjs.LICENSE). Choosing a fixed FPS calculates the frame count from the scene duration.
