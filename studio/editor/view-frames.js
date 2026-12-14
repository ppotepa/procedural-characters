// Each view owns its pending callback. The browser only schedules the active view.
export function viewFrames({active,hidden,request,cancel}) {
  const pending=new WeakMap();
  let scheduled=null;

  function suspend() {
    if (!scheduled) return;
    cancel(scheduled.id);
    scheduled=null;
  }

  function schedule() {
    const view=active();
    if (scheduled || !view || !pending.has(view) || hidden()) return;
    const token={id:0};
    scheduled=token;
    token.id=request(now=>{
      if (scheduled!==token) return;
      scheduled=null;
      if (active()!==view || hidden()) return;
      const callback=pending.get(view);
      pending.delete(view);
      callback?.(now);
    });
  }

  return {
    schedule,suspend,
    request(view,callback) {
      pending.set(view,callback);
      if (active()===view) schedule();
    },
    cancel(view) {
      pending.delete(view);
      if (active()===view) suspend();
    },
  };
}
