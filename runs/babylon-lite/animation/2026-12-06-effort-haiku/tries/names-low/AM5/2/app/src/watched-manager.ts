import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// Creates an ordinary animation manager that reports every update.
// The onUpdate option is a per-manager callback that the library invokes
// with each update's delta, so it is set here at creation time and is not
// touched by blending, weight fading, or task/clip additions made later.
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    return createAnimationManager({
        onUpdate: (deltaMs: number) => {
            onStep(deltaMs);
        },
    });
}
