import {
    addAnimationTask,
    createAnimationManager,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that calls `onStep` once for every
 * `updateAnimationManager(manager, deltaMs)` call. It passes the step that
 * update applied to the animations, so when `fixedDeltaMs` is set, `onStep`
 * gets that value, not the `deltaMs` passed in.
 *
 * The report comes from a plain task added to this manager, not from the
 * manager's hooks:
 * - `onUpdate` is only called by the startAnimationManager loop.
 *   updateAnimationManager never calls it.
 * - `_preUpdate` and the task category handler are single slots. Weight
 *   fading and enableAnimationBlending / enablePropertyAnimationBlending
 *   fill them, so anything we put there could be replaced.
 * The task has no category, so a blending category handler never skips it.
 * A task can belong to only one manager, so each manager reports only its
 * own updates.
 *
 * If the update does nothing (no fixedDeltaMs and a negative or non-finite
 * deltaMs), no task runs, so `onStep` is not called.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    const reporter = createAnimationTask((_manager, stepMs) => {
        onStep(stepMs);
    });
    addAnimationTask(manager, reporter);
    return manager;
}
