import {
    addAnimationTask,
    createAnimationManager,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that reports each update.
 *
 * Each update calls `onStep` once with the step it applies to the animations.
 * The report comes from an uncategorized task, which the update hands that
 * step to. It does not use `_preUpdate` or the category handler, since
 * weighted blending can replace those.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    const reporter = createAnimationTask((_manager, stepMs) => {
        onStep(stepMs);
    });
    addAnimationTask(manager, reporter);
    return manager;
}
