let dirtyDepth = 0;
const pending: Array<() => void> = [];

export const PORTAL_DIRTY_CHANGE_EVENT = "scorp-portal-dirty-change";

function emitDirtyChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PORTAL_DIRTY_CHANGE_EVENT));
}

export function portalMarkDirty() {
  dirtyDepth += 1;
  emitDirtyChange();
}

export function portalMarkClean() {
  dirtyDepth = Math.max(0, dirtyDepth - 1);
  if (dirtyDepth === 0) {
    while (pending.length) {
      pending.shift()?.();
    }
  }
  emitDirtyChange();
}

export function portalIsDirty() {
  return dirtyDepth > 0;
}

export function portalEnqueueDelta(fn: () => void) {
  if (portalIsDirty()) {
    pending.push(fn);
    return;
  }
  fn();
}