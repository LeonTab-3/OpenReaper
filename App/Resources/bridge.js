// What the page's @tauri-apps/api talks to. On Android Tauri provides this; here Bridge.swift answers.
(() => {
  if (window.__TAURI_INTERNALS__) return;
  const native = window.webkit.messageHandlers.reaper;
  const callbacks = new Map();
  let next = 1;
  const internals = {
    metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main', windowLabel: 'main' } },
    transformCallback(callback, once = false) {
      const id = next++;
      callbacks.set(id, (data) => {
        if (once) callbacks.delete(id);
        return callback?.(data);
      });
      return id;
    },
    unregisterCallback: (id) => void callbacks.delete(id),
    runCallback: (id, data) => void callbacks.get(id)?.(data),
    convertFileSrc: (path) => path,
    // Android's back button: the iPhone has none, so those requests end here.
    invoke: (command, args = {}) =>
      command.startsWith('plugin:app|') ? Promise.resolve(null) : native.postMessage({ command, args: JSON.stringify(args) }),
  };
  Object.defineProperty(window, '__TAURI_INTERNALS__', { value: internals });
})();
