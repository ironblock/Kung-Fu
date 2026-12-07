import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    goToFrame,
    playAnimation,
    stopAnimation,
    type AnimationManager,
} from "@babylonjs/lite";

const PULSE_DURATION_S = 0.4; // 0.2 s up to 1.5, then 0.2 s back down to 1

/**
 * Creates a press-pulse for one button. Nothing moves until the returned
 * function is called; each call restarts the pulse from its beginning.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const clip = createPropertyAnimationClip("pulse", [
        {
            path: "scale",
            interpolation: "linear",
            keys: [
                { time: 0, value: 1 },
                { time: 0.2, value: 1.5 },
                { time: PULSE_DURATION_S, value: 1 },
            ],
        },
    ]);

    const group = createPropertyAnimationGroup(manager, button, clip, {
        loop: false,
        fromTime: 0,
        toTime: PULSE_DURATION_S,
    });

    // The group starts playing on creation; stop it so nothing moves before the first press.
    stopAnimation(group);

    return () => {
        stopAnimation(group); // rewind to the start; clears a finished/stopped state
        goToFrame(group, 0); // write scale = 1 at once and pause at the start
        playAnimation(group); // resume the pulse from its beginning
    };
}
