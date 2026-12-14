// One rate control for the entire session. Each editor owns its playhead.
export function studioClock(control) {
  const rates = [0,4,6,8,10,12,15,20,24,30];
  for (const rate of rates) control.add(new Option(rate ? rate+" FPS" : "Płynnie", rate));
  try {
    const saved = Number(localStorage.getItem("pc-fps"));
    if (rates.includes(saved)) control.value = String(saved);
  } catch { /* Storage can be blocked for local files. */ }

  let origin = 0, time = 0;
  function reset() {
    origin = time = performance.now();
  }
  control.addEventListener("change", () => {
    reset();
    try { localStorage.setItem("pc-fps", control.value); } catch { /* Session only. */ }
  });
  return {
    control, reset,
    get fps() { return Number(control.value); },
    advance(now, minimum = 0) {
      // Sample from the origin so late animation callbacks never shift later frames.
      const fps = this.fps;
      const next = fps ? origin + Math.floor((now-origin)*fps/1000+1e-9)*1000/fps : now;
      const delta = next-time;
      if (delta <= 0 || (!fps && delta < minimum)) return null;
      time = next;
      return delta;
    },
  };
}
