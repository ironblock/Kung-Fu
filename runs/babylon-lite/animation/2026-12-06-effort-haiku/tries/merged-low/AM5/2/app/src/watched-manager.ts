import {
    addAnimationTask,
    createAnimationManager,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Creates an ordinary AnimationManager that reports the step of every update.
 *
 * A task is registered on the manager, so it runs once per updateAnimationManager
 * call. Tasks added later by other code run as usual, and blending or weight
 * fades do not touch this task. The reported step is fixedDeltaMs when that is
 * above 0 (the library ignores the passed delta in that case), else the delta
 * passed to the update.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    const reporter = createAnimationTask((m, deltaMs) => {
        onStep(m.fixedDeltaMs > 0 ? m.fixedDeltaMs : deltaMs);
    });
    addAnimationTask(manager, reporter);
    return manager;
}
