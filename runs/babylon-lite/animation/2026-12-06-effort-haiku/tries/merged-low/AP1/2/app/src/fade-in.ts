import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs`, starting now.
 *
 * The fade is a non-looping property animation group attached to `manager`.
 * The caller must keep calling `updateAnimationManager(manager, dt)` every frame.
 * Once the fade ends, the group stops writing, so `panel.alpha` stays at 1
 * until the caller changes it. The returned group's `isPlaying` becomes false
 * when the fade is over.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    // A group needs toTime > fromTime, so a zero or invalid duration becomes 1 ms.
    const seconds = durationMs > 0 ? durationMs / 1000 : 0.001;

    // Start from 0 right away, rather than on the first update.
    panel.alpha = 0;

    const clip = createPropertyAnimationClip("fade-in", [
        {
            path: "alpha",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: seconds, value: 1 },
            ],
        },
    ]);

    return createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        fromTime: 0,
        toTime: seconds,
    });
}
