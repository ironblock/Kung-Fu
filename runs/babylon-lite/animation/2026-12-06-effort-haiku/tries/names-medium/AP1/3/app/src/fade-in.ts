import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    playAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

let fadeCount = 0;

/**
 * Fades `panel.alpha` linearly from 0 to 1 over `durationMs` milliseconds.
 * The fade starts immediately on `manager`; the manager must be updated each frame.
 * After the fade completes, `panel.alpha` stays at 1.
 * Returns the group playing the fade; `group.isPlaying` becomes false when it ends.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    // Guard against zero/negative durations, which would produce a degenerate clip.
    const duration = Math.max(durationMs, 1);

    // Keys are expressed in milliseconds: frameRate 1000 makes one frame equal one millisecond.
    const clip = createPropertyAnimationClip(
        `fade-in-${fadeCount++}`,
        [
            {
                path: "alpha",
                keys: [
                    { frame: 0, value: 0 },
                    { frame: duration, value: 1 },
                ],
                interpolation: "linear",
            },
        ],
        { frameRate: 1000 },
    );

    const group = createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        speedRatio: 1,
    });

    // Apply the starting value right away so the panel does not flash its old alpha.
    panel.alpha = 0;
    playAnimation(group);

    return group;
}
