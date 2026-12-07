import {
    addAnimationTask,
    createAnimationManager,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that calls `onStep` once per update it applies, with the step that update used: `fixedDeltaMs` when it is above 0 (the library then ignores the delta it is passed), otherwise the delta passed in.
 *
 * The report is a task, added first, so it runs before every other task. It is not a hook on the manager: `updateAnimationManager` never calls `onUpdate`, and weighted blending fills a single slot on the manager that a hook could be overwritten in.
 *
 * Gaps:
 * - An update the library ignores (no `fixedDeltaMs`, and a negative or non-finite delta) runs no tasks, so `onStep` is not called for it.
 * - `clearAnimationManager` deactivates every task, this one included, so reporting stops after a clear.
 * - If `onStep` throws, that update stops before the other tasks run.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    const reporter = createAnimationTask((m, deltaMs) => {
        onStep(m.fixedDeltaMs > 0 ? m.fixedDeltaMs : deltaMs);
    });
    addAnimationTask(manager, reporter);
    return manager;
}
