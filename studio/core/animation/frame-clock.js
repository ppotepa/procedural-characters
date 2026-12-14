// Absolute time, including non-divisors of 1000. No accumulation of rounded intervals.
export function frameTime(time, fps) {
  return time == null || !fps ? time : Math.floor(time * fps / 1000 + 1e-9) * 1000 / fps;
}

// Sample from the origin so late callbacks never shift later frames.
export function frameClock() {
  let origin = 0;
  let time = 0;
  return {
    reset(now) {
      origin = time = now;
    },
    advance(now, fps, minimum = 0) {
      const next = fps ? origin + frameTime(now - origin, fps) : now;
      const delta = next - time;
      if (delta <= 0 || (!fps && delta < minimum)) return null;
      time = next;
      return delta;
    },
  };
}
