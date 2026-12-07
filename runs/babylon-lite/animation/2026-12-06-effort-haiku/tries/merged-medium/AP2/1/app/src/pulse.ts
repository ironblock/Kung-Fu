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
const HALF_PULSE_SECONDS = 0.2;

// Linear 1 -> 1.5 -> 1 over 0.4 s. Shared by every button; the clip holds no per-button state.
const pulseClip = createPropertyAnimationClip("pulse", [
    {
        path: "scale",
        keys: [
            { time: 0, value: REST_SCALE },
            { time: HALF_PULSE_SECONDS, value: PEAK_SCALE },
            { time: 2 * HALF_PULSE_SECONDS, value: REST_SCALE },
        ],
        interpolation: "linear",
    },
]);

/**
 * Creates a pulse for one button. The returned function starts a pulse from its
 * beginning on every call, including when a pulse is already running.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    // Creating the group attaches it to the manager and starts it playing, so stop it
    // straight away. A stopped group writes nothing, so the button does not move until a press.
    const group = createPropertyAnimationGroup(manager, button, pulseClip, {
        loop: false,
        fromTime: 0,
        toTime: 2 * HALF_PULSE_SECONDS,
    });
    stopAnimation(group);

    return () => {
        // Seek to the start (writes scale = 1 now, and pauses), then resume from there.
        // This works whether the previous pulse is still running or has already finished.
        goToFrame(group, 0);
        playAnimation(group);
    };
}
