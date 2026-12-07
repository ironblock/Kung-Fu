import {
  addAnimationTask,
  createAnimationManager,
  createAnimationTask,
  type AnimationManager,
} from "@babylonjs/lite";

/**
 * Creates an animation manager that reports the step each update applies.
 *
 * A reporter task is added first, so it runs at the start of every update,
 * before any clip or task that other code adds later. The step is the one the
 * update uses: `fixedDeltaMs` when it is above 0 (the library ignores the
 * passed delta then), otherwise the passed delta. A negative or non-finite
 * delta makes the library's update do nothing, so 0 is reported for it.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
  const manager = createAnimationManager();

  const reporter = createAnimationTask((m, deltaMs) => {
    let stepMs: number;
    if (m.fixedDeltaMs > 0) {
      stepMs = m.fixedDeltaMs;
    } else if (Number.isFinite(deltaMs) && deltaMs >= 0) {
      stepMs = deltaMs;
    } else {
      stepMs = 0;
    }
    onStep(stepMs);
  });

  addAnimationTask(manager, reporter);
  return manager;
}
