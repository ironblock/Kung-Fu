import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    goToFrame,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const clip = createPropertyAnimationClip("pulse", [
        {
            path: "scale",
            interpolation: "linear",
            keys: [
                { time: 0, value: 1 },
                { time: 0.2, value: 1.5 },
                { time: 0.4, value: 1 },
            ],
        },
    ]);
    // Creating the group attaches it to the manager and starts it; park it until the first press.
    const group = createPropertyAnimationGroup(manager, button, clip, { loop: false });
    stopAnimation(group);

    return () => {
        stopAnimation(group); // clears any finished/stopped state and rewinds to the start
        goToFrame(group, 0); // writes the start value now (pauses the group)
        playAnimation(group); // resumes from time 0 on the next manager update
    };
}
