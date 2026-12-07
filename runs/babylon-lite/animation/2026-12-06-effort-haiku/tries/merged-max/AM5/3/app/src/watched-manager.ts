import { addAnimationTask, createAnimationManager, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// The step one updateAnimationManager call applies, mirroring the library:
// a positive fixedDeltaMs replaces the delta that was passed in.
function appliedStepMs(manager: AnimationManager, deltaMs: number): number {
    if (manager.fixedDeltaMs > 0) {
        return manager.fixedDeltaMs;
    }
    return Number.isFinite(deltaMs) && deltaMs >= 0 ? deltaMs : 0;
}

// An ordinary manager plus one task, added first, that reports each update.
// The task is used instead of onUpdate (which updateAnimationManager never
// calls) and instead of the _preUpdate or task-category slots, which other
// code can replace. Each manager gets its own task.
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    addAnimationTask(
        manager,
        createAnimationTask((owner, deltaMs) => {
            onStep(appliedStepMs(owner, deltaMs));
        }),
    );
    return manager;
}
