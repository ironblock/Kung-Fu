import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
    stopAnimation,
    type AnimationManager,
} from "@babylonjs/lite";

// Scale goes 1 -> 1.5 over 0.2 s, then 1.5 -> 1 over the next 0.2 s, linearly.
// The clip is data only, so one instance is shared by every button.
const PULSE_DURATION = 0.4;
const pulseClip = createPropertyAnimationClip("pulse", [
    {
        path: "scale",
        keys: [
            { time: 0, value: 1 },
            { time: 0.2, value: 1.5 },
            { time: 0.4, value: 1 },
        ],
        interpolation: "linear",
    },
]);

export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    // One non-looping group per button. It is attached to the manager now, so
    // stop it straight away: nothing is written until the first press.
    const group = createPropertyAnimationGroup(manager, button, pulseClip, {
        loop: false,
        fromTime: 0,
        toTime: PULSE_DURATION,
    });
    stopAnimation(group);

    return () => {
        // stopAnimation rewinds to the start and writes nothing; playAnimation
        // then replays from the beginning. This also works after a pulse has
        // finished (the group is then stopped with isPlaying false), and during
        // a pulse, where it restarts it.
        stopAnimation(group);
        playAnimation(group);
    };
}
