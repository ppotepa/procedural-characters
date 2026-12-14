export function lazyWasm(load) {
  let backend;
  return function getBackend() {
    if (backend === undefined) {
      try {
        backend = new WebAssembly.Instance(new WebAssembly.Module(load())).exports;
      } catch {
        // CSP or unavailable WebAssembly. Avoid retrying every frame.
        backend = null;
      }
    }
    return backend;
  };
}
