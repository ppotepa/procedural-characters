export function embedSnippet(actor, scene, fps) {
    const literal = value => JSON.stringify(value,null,2).replaceAll("<","\\u003c");
    return '<div id="npc"></div>\n<script src="portrait-player.bundle.js"></script>\n<script>\n' +
      'const face = ProceduralCharacters.createPortrait(document.querySelector("#npc"), ' + literal(actor) + ');\n' +
      'const duration = face.setScene(' + literal(scene) + ');\n' +
      `const fps = ${fps};
const stepMs = fps ? 1000/fps : 0;
const start = performance.now();
let last;
function draw(now) {
  const elapsed = Math.max(0, now-start) % (duration+1250);
  const time = ProceduralCharacters.frameTime(elapsed, fps);
  if (time !== last) {
    face.render(time, true, {stepMs});
    last = time;
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
</script>`;
  }
