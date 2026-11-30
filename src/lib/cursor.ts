// A tiny shared store for the reticle's label. DOM elements can also set a label with
// data-cursor="View"; this store is for things the DOM can't see, such as a WebGL card or the
// hero's clipped reel. Set the label only when it changes, and clear it on the way out.

type Listener = (label: string | null) => void;

let current: string | null = null;
const listeners = new Set<Listener>();

export const cursorLabel = {
  get: () => current,
  set(next: string | null) {
    if (next === current) return;
    current = next;
    listeners.forEach((l) => l(next));
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
