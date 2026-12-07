import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1 at a constant rate over `durationMs`.
 * The fade starts immediately; the caller must keep calling
 * updateAnimationManager(manager, deltaMs) every frame.
 * After the fade, alpha stays at 1 until the caller sets it.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    // Whatever alpha was before, the fade starts from 0. Set it now, because a
    // newly created group writes nothing until the next manager update.
    panel.alpha = 0;

    // Durations are in seconds for the clip. toTime must exceed fromTime, so a
    // zero duration is clamped to 1 ms.
    const durationSec = Math.max(durationMs, 1) / 1000;

    const clip = createPropertyAnimationClip("fadeIn", [
        {
            path: "alpha",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: durationSec, value: 1 },
            ],
        },
    ]);

    // loop: false so the group stops at toTime, writes the final value 1,
    // and reports isPlaying === false when the fade is over.
    return createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        fromTime: 0,
        toTime: durationSec,
    });
}
