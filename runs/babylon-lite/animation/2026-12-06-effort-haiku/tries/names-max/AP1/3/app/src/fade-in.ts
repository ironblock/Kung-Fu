import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1, linearly over `durationMs`, starting now.
 *
 * The caller updates `manager` every frame. The returned group's `isPlaying`
 * turns false once the fade has finished; `panel.alpha` then stays at 1 until
 * the caller sets it.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive finite number, got ${durationMs}`);
    }

    // Start from 0 whatever alpha was before, so the panel doesn't show its old value.
    panel.alpha = 0;

    // Keyframe times are in seconds (the glTF convention). The declarations don't state the unit.
    const clip = createPropertyAnimationClip("panel-fade-in", [
        {
            path: "alpha",
            keys: [
                { time: 0, value: 0 },
                { time: durationMs / 1000, value: 1 },
            ],
            interpolation: "linear",
        },
    ]);

    const group = createPropertyAnimationGroup(manager, panel, clip, { loop: false });

    // Add the group only if createPropertyAnimationGroup hasn't already registered it.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
