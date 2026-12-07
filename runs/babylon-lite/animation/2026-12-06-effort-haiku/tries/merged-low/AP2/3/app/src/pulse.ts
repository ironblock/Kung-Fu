import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    pauseAnimation,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// One pulse: scale 1 -> 1.5 over 0.2 s, then 1.5 -> 1 over the next 0.2 s.
// Linear keys give a steady rate. The clip is non-looping, so after 0.4 s it
// holds its last value (1) and stops writing.
const PULSE_CLIP = createPropertyAnimationClip("pulse", [
    {
        path: "scale",
        keys: [
            { time: 0, value: 1 },
            { time: 0.2, value: 1.5 },
            { time: 0.4, value: 1 },
        ],
    },
]);

/**
 * Creates a pulse for one button. The returned function starts a pulse from
 * its beginning on each call, restarting it if one is already running.
 * Nothing is written to the button until the first call.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const group = createPropertyAnimationGroup(manager, button, PULSE_CLIP, {
        loop: false,
        fromTime: 0,
        toTime: 0.4,
    });

    // The group starts playing when created; hold it until the first press
    // so the button does not move before then.
    pauseAnimation(group);

    return () => {
        // stopAnimation rewinds to the start without writing; playAnimation
        // then resumes from there. This also replays a finished pulse, which
        // would otherwise stay at its end.
        stopAnimation(group);
        playAnimation(group);
    };
}
