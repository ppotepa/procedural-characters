// The studio owns animation callbacks and cadence. A dialogue owns its
// playhead, wrap interval, and paused state across renderer remounts.
export function conversationTransport({clock,request,cancel},paint) {
  let time=0, duration=1250, playing=false;

  function tick(now) {
    const delta=clock.advance(now,1000/30);
    if(delta!==null) {
      time=(time+delta)%duration;
      paint();
    }
    request(tick);
  }

  return {
    get time() { return time; },
    get duration() { return duration; },
    get playing() { return playing; },
    setTime(value) { time=value; },
    setDuration(value) { duration=value; },
    play(value) {
      cancel();
      playing=value;
      clock.reset();
      paint();
      if(playing) request(tick);
    },
  };
}
