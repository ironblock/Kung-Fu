import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    goToFrame,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const UP_SECONDS = 0.2;
const DOWN_SECONDS = 0.2;
const PULSE_SECONDS = UP_SECONDS + DOWN_SECONDS;

/**
 * Returns a function that starts a scale pulse on `button`. Every call starts one
 * pulse from its beginning, including a call made during a pulse. The caller must
 * update `manager` every frame.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const clip = createPropertyAnimationClip("pulse", [
        {
            path: "scale",
            interpolation: "linear",
            keys: [
                { time: 0, value: REST_SCALE },
                { time: UP_SECONDS, value: PEAK_SCALE },
                { time: PULSE_SECONDS, value: REST_SCALE },
            ],
        },
    ]);

    // One group per button, reused for every press. Groups loop by default, so
    // loop: false is needed to stop at the rest value.
    const group = createPropertyAnimationGroup(manager, button, clip, {
        loop: false,
        speedRatio: 1,
        fromTime: 0,
        toTime: PULSE_SECONDS,
    });

    // A new group starts playing straight away. Stop it so nothing moves before the first press.
    stopAnimation(group);

    return () => {
        // Rewind to the start, which also writes scale 1 at once, then play from there.
        // playAnimation alone would not replay a group that has already finished.
        goToFrame(group, 0);
        playAnimation(group);
    };
}
