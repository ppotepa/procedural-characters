# Embedded portrait player

Open [conversation.html](conversation.html#seed=2s6ur5&actor=0) from disk. The two portraits share one seeded identity, light, text and scene clock. Their relationship settings differ. Change the cast seed and zero-based actor slot to try another person. The page uses synthetic settings, independent of game saves, the model server and hidden character state.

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

Klatka JSON in sculpt.html exports a trusted local snapshot. Parse it with JSON.parse, pass its person and optional view to createPortrait, then pass the parsed object to renderFrame. Retain the same object while drawing it. Treat imported data as read-only. View contains camera, materials and layer choices. Both targets accept azimuth and elevation in degrees, fill as a fraction and shadows as a boolean. SVG uses a frontal height field with a shallow forward component for grazing rays and fades the key behind the face. Its shadow switch controls the local nasal shadow. WebGL tests the whole mesh. Crops, highlights, contrast and style controls remain target specific. The SVG stays frontal during camera rotation. The low-level svgTarget(host) and webglTarget(canvas) also accept the same frame plus view as arguments to the function they return. Call dispose on the WebGL drawing function when retiring its canvas.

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
- `setScene(settings)` replaces the scene and returns its action duration in milliseconds, excluding idle time. Time starts at zero. A scene can have a sustained mood, one transient reaction and a text activity. Mode is `idle`, `speech` or `typing`. Speech follows spelling and punctuation. It has no audio input or speech synthesis. Set `idle: false` for a motionless baseline. Energy, stress, intensity, trust, close and mask range from 0 to 100. The host chooses how to map narrative state to these controls.
- `render(timeMs, playing)` samples an absolute time in the scene. The second argument enables the live relief canvas. Omit it for a frozen SVG frame. Seeking does not consume random values. The last speech cue returns to the resting expression. For continuous idle motion keep advancing time beyond the action.
- `setLight(key)` changes illumination. `snapshot()` returns a self-contained SVG string with embedded relief or a PNG data URL for WebGL. `destroy()` detaches the portrait. The host owns animation cancellation.
- `await person.bake({duration, size:128, frames:64})` returns a PNG Blob as `png` and a JSON-compatible `meta` object. The renderer uses an isolated rig, so the preview can keep playing. The host should wait for one export to finish before starting another. Use a positive duration, 1–144 frames, 16–512 pixels per square frame and at most 4096 pixels per sheet side.

## Reading an exported sheet

Use `meta.duration` in milliseconds and `meta.frames.length` for playback. Frame i starts at `i / frameCount * duration`. Each entry contains `{x,y,time}` measured from the top left. The square side is `meta.size`. The transparent PNG is packed in rows with `meta.columns` and `meta.rows`. A partial last row remains transparent. For a finite scene, stop on the last frame. Repeating the sheet restarts both the activity and the idle cycle.

```js
const i = Math.min(meta.frames.length - 1,
  Math.floor(Math.max(0, elapsedMs) / meta.duration * meta.frames.length));
const {x, y} = meta.frames[i];
ctx.clearRect(0, 0, 128, 128);
ctx.drawImage(image, x, y, meta.size, meta.size, 0, 0, 128, 128);
```

The example page offers 16, 64 or 144 frames and 64, 128 or 256 pixels. Choose the active relationship before exporting. Press the play-text button after editing a phrase. Rebuilding the preview or changing export settings invalidates older links. The standalone player bundles faces.js, see [facesjs.LICENSE](facesjs.LICENSE). The experiment and its game content remain local to the worktree.
