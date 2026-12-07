import {
    addAnimationTask,
    createAnimationManager,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

// The step an update applies: with fixedDeltaMs above 0 the library uses that
// instead of the frame time. Otherwise a negative or non-finite frame time makes
// the update do nothing, so the step is 0.
function appliedStepMs(manager: AnimationManager, deltaMs: number): number {
    if (manager.fixedDeltaMs > 0) {
        return manager.fixedDeltaMs;
    }
    return Number.isFinite(deltaMs) && deltaMs >= 0 ? deltaMs : 0;
}

export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    // A task rather than onUpdate, which updateAnimationManager never calls, or the
    // single hook slot that blending fills, so later blending does not displace it.
    // Added first, it runs before the other tasks on each update.
    addAnimationTask(
        manager,
        createAnimationTask((m, deltaMs) => {
            onStep(appliedStepMs(m, deltaMs));
        }),
    );
    return manager;
}
