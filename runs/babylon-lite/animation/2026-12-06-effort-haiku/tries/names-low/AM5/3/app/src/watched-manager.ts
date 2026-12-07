import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// Creates an ordinary animation manager whose updates are reported through
// the manager's own `onUpdate` hook. Each call to updateAnimationManager on
// this manager results in one call to onStep with that update's step.
// Because the hook belongs to this manager only, other managers are not
// affected, and clips/tasks, blending, and weight fades behave as usual.
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    return createAnimationManager({
        onUpdate: (deltaMs: number) => {
            onStep(deltaMs);
        },
    });
}
