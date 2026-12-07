import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PULSE_HALF_SECONDS = 0.2;
const PULSE_PEAK_SCALE = 1.5;
const REST_SCALE = 1;

/**
 * Returns a function that starts one scale pulse on `button` each time it is called.
 * A pulse goes from 1 to 1.5 over 0.2 s, then back to 1 over the next 0.2 s, and
 * rests at 1. Each call restarts the pulse from its beginning, even mid-pulse.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const clip = createPropertyAnimationClip("pulse", [
        {
            path: "scale",
            interpolation: "linear",
            keys: [
                { time: 0, value: REST_SCALE },
                { time: PULSE_HALF_SECONDS, value: PULSE_PEAK_SCALE },
                { time: PULSE_HALF_SECONDS * 2, value: REST_SCALE },
            ],
        },
    ]);

    const group = createPropertyAnimationGroup(manager, button, clip, {
        loop: false,
        fromTime: 0,
        toTime: PULSE_HALF_SECONDS * 2,
    });

    // The group is attached and playing on creation; keep it idle until the first press.
    stopAnimation(group);

    return () => {
        // stopAnimation rewinds to the start (and writes nothing); playAnimation then
        // plays from the start, which also covers a press during or after a pulse.
        stopAnimation(group);
        playAnimation(group);
    };
}
