import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    goToFrame,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// The clip's keys sit at times 0, 1 and 2 and the group plays at 5x, so each
// unit is 0.2 s of real time. Key times are stored as float32, where 0.2 and 0.4
// are not exact but whole numbers are, so the pulse peaks at exactly 1.5 at
// 200 ms and ends, exactly at 1, at 400 ms.
const PULSE_SPEED = 5;

export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const clip = createPropertyAnimationClip("pulse", [
        {
            path: "scale",
            interpolation: "linear",
            keys: [
                { time: 0, value: 1 },
                { time: 1, value: 1.5 },
                { time: 2, value: 1 },
            ],
        },
    ]);

    // Creating the group attaches it to the manager and starts it playing, but
    // writes nothing until the next update. Stopping it right away means nothing
    // moves before the first press. It is non-looping, so at the end it writes 1
    // and stops.
    const group = createPropertyAnimationGroup(manager, button, clip, {
        loop: false,
        speedRatio: PULSE_SPEED,
    });
    stopAnimation(group);

    return () => {
        // Seek to the start, which writes scale = 1 now, then play from there.
        // This restarts the pulse whether it has not started yet, is running
        // or has finished.
        goToFrame(group, 0);
        playAnimation(group);
    };
}
