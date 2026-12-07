import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    pauseAnimation,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Returns the press handler for one button. Each call starts one pulse of
 * `button.scale`: 1 -> 1.5 over 0.2 s, then 1.5 -> 1 over the next 0.2 s, then
 * rests at 1. Nothing moves until the first call, and a call during a pulse
 * restarts it from the beginning. `manager` must be updated every frame.
 */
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

    const group = createPropertyAnimationGroup(manager, button, clip, {
        loop: false,
        fromTime: 0,
        toTime: clip.duration,
    });

    // A new group starts playing right away, so hold it until the first press.
    pauseAnimation(group);

    return () => {
        // stopAnimation rewinds to the start. playAnimation alone would leave a
        // finished group at its end, so a later press would not pulse.
        stopAnimation(group);
        playAnimation(group);
    };
}
