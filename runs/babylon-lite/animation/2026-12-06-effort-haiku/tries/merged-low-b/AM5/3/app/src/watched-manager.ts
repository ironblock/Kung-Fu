import { createAnimationManager, type AnimationManager } from "@babylonjs/lite";

type PreUpdate = (manager: AnimationManager, deltaMs: number) => void;

// The step an update applies (see animation-notes.md, note 20): a positive
// fixedDeltaMs replaces the passed delta, and a negative or non-finite delta
// makes the update do nothing, which is a step of 0.
function appliedStep(manager: AnimationManager, deltaMs: number): number {
  const fixed = manager.fixedDeltaMs;
  const step = fixed > 0 ? fixed : deltaMs;
  return Number.isFinite(step) && step >= 0 ? step : 0;
}

export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
  const manager = createAnimationManager();

  // The library's per-update hook is `_preUpdate`. Keep any value that other
  // code assigns to it, and always run the reporter alongside it, so that
  // later changes to the manager do not drop the reports.
  let other: PreUpdate | undefined = manager._preUpdate;
  const report: PreUpdate = (m, d) => onStep(appliedStep(m, d));
  const combined: PreUpdate = (m, d) => {
    report(m, d);
    other?.(m, d);
  };

  Object.defineProperty(manager, "_preUpdate", {
    configurable: true,
    enumerable: true,
    get: () => combined,
    set: (fn: PreUpdate | undefined) => {
      other = fn;
    },
  });

  return manager;
}
