import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

type PreUpdate = (manager: AnimationManager, deltaMs: number) => void;

// The step that updateAnimationManager applies. A fixedDeltaMs above 0 replaces the
// passed delta, even when that delta is 0, negative or NaN. Without it, a negative or
// non-finite delta makes the update do nothing, so the applied step is 0.
function appliedStepMs(manager: AnimationManager, deltaMs: number): number {
  if (manager.fixedDeltaMs > 0) return manager.fixedDeltaMs;
  return Number.isFinite(deltaMs) && deltaMs >= 0 ? deltaMs : 0;
}

export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
  const manager = createAnimationManager();

  // Hook into this manager's own pre-update slot. Other code may assign _preUpdate later
  // (for example when weighted blending is switched on), so the property is an accessor:
  // the library always reads our reporting hook, and any assigned function is kept and
  // called after the report. Only this manager's updates are reported.
  let inner: PreUpdate | undefined = manager._preUpdate;
  const report: PreUpdate = (m, deltaMs) => {
    onStep(appliedStepMs(m, deltaMs));
    inner?.(m, deltaMs);
  };

  Object.defineProperty(manager, "_preUpdate", {
    configurable: true,
    enumerable: true,
    get: (): PreUpdate => report,
    set: (fn: PreUpdate | undefined) => {
      inner = fn;
    },
  });

  return manager;
}
