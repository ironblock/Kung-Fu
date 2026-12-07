import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    pauseAnimation,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PHASE_SECONDS = 0.2;
const PEAK_SCALE = 1.5;
const REST_SCALE = 1;

// Scale goes 1 -> 1.5 -> 1 over two linear spans of 0.2 s each.
const pulseClip = createPropertyAnimationClip("pulse", [
    {
        path: "scale",
        keys: [
            { time: 0, value: REST_SCALE },
            { time: PHASE_SECONDS, value: PEAK_SCALE },
            { time: PHASE_SECONDS * 2, value: REST_SCALE },
        ],
    },
]);

/**
 * Creates a pulse for one button. The returned function starts a pulse from
 * its beginning on every call, including while a pulse is already running.
 * Nothing is written to the button until the first call.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const group = createPropertyAnimationGroup(manager, button, pulseClip, {
        loop: false,
        fromTime: 0,
        toTime: PHASE_SECONDS * 2,
    });
    // Created groups start playing; hold it so nothing is written before a press.
    pauseAnimation(group);

    return () => {
        // stopAnimation rewinds to fromTime and clears any finished/stopped state,
        // so playAnimation always starts a fresh pulse.
        stopAnimation(group);
        playAnimation(group);
    };
}
