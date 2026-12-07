import { createAnimationManager, type AnimationManager } from "@babylonjs/lite";

type PreUpdate = (manager: AnimationManager, deltaMs: number) => void;

/**
 * Creates an ordinary animation manager that calls `onStep` once per
 * `updateAnimationManager` call, with the step that update applied.
 *
 * The hook lives on this manager only (not on any shared module state), so
 * each manager reports only its own updates. `_preUpdate` is wrapped with an
 * accessor so that anything else that assigns it later (for example, blending
 * setup) is chained in front of the reporting rather than replacing it.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
  const manager = createAnimationManager();

  let inner: PreUpdate | undefined;

  const hook: PreUpdate = (m, deltaMs) => {
    inner?.(m, deltaMs);

    // Mirror the library's rules: a positive fixedDeltaMs replaces deltaMs
    // entirely; otherwise a negative or non-finite deltaMs makes the update a no-op.
    if (m.fixedDeltaMs > 0) {
      onStep(m.fixedDeltaMs);
    } else if (Number.isFinite(deltaMs) && deltaMs >= 0) {
      onStep(deltaMs);
    }
  };

  Object.defineProperty(manager, "_preUpdate", {
    configurable: true,
    enumerable: true,
    get: () => hook,
    set: (value: PreUpdate | undefined) => {
      inner = value;
    },
  });

  return manager;
}
