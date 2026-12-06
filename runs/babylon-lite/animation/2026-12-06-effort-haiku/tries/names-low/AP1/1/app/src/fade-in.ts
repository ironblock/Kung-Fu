import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

let fadeCounter = 0;

/**
 * Fades `panel.alpha` from 0 to 1 linearly over `durationMs` milliseconds.
 * The fade starts immediately on `manager`; the manager must be updated every frame.
 * After the fade completes, alpha stays at 1 until changed by the caller.
 * Returns the group playing the fade; `isPlaying` becomes false when the fade is over.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    panel.alpha = 0;

    // Frames at 1000 fps are milliseconds, so keyframe times match durationMs exactly.
    const clip = createPropertyAnimationClip(
        `panel-fade-in-${fadeCounter++}`,
        [
            {
                path: "alpha",
                keys: [
                    { frame: 0, value: 0 },
                    { frame: durationMs, value: 1 },
                ],
                frameRate: 1000,
                interpolation: "linear",
            },
        ],
        { frameRate: 1000 },
    );

    const group = createPropertyAnimationGroup(manager, panel, clip, { loop: false });

    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
