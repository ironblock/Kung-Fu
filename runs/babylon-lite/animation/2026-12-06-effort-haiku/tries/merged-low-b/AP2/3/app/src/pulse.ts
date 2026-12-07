import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    pauseAnimation,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PULSE_HALF_SECONDS = 0.2;
const PULSE_PEAK_SCALE = 1.5;
const PULSE_REST_SCALE = 1;

/**
 * Creates a pulse for one button. The returned function starts one pulse from
 * its beginning each time it is called; a call during a running pulse restarts it.
 * Nothing is written to the button until the first call.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const clip = createPropertyAnimationClip("pulse", [
        {
            path: "scale",
            keys: [
                { time: 0, value: PULSE_REST_SCALE },
                { time: PULSE_HALF_SECONDS, value: PULSE_PEAK_SCALE },
                { time: PULSE_HALF_SECONDS * 2, value: PULSE_REST_SCALE },
            ],
            interpolation: "linear",
        },
    ]);

    const group = createPropertyAnimationGroup(manager, button, clip, {
        loop: false,
        fromTime: 0,
        toTime: PULSE_HALF_SECONDS * 2,
    });

    // Creation starts the group playing, which would write the rest scale on the
    // next update. Pause it so the button is untouched until the first press.
    pauseAnimation(group);

    return () => {
        // stopAnimation rewinds to the start (writing nothing); playAnimation then
        // plays from the beginning, even if the group was mid-pulse or had finished.
        stopAnimation(group);
        playAnimation(group);
    };
}
