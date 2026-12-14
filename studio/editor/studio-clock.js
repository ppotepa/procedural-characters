import { frameClock } from "../core/animation/frame-clock.js";

// One rate control for the entire session. Each editor owns its playhead.
export function studioClock(control) {
  const rates = [0,4,6,8,10,12,15,20,24,30];
  for (const rate of rates) control.add(new Option(rate ? rate+" FPS" : "Płynnie", rate));
  try {
    const saved = Number(localStorage.getItem("pc-fps"));
    if (rates.includes(saved)) control.value = String(saved);
  } catch { /* Storage can be blocked for local files. */ }

  const clock = frameClock();
  function reset() {
    clock.reset(performance.now());
  }
  control.addEventListener("change", () => {
    reset();
    try { localStorage.setItem("pc-fps", control.value); } catch { /* Session only. */ }
  });
  return {
    control, reset,
    get fps() { return Number(control.value); },
    advance(now, minimum = 0) {
      return clock.advance(now, this.fps, minimum);
    },
  };
}
