import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Fades a panel's alpha from 0 to 1 linearly over `durationMs`, starting now.
 * The fade runs as a property animation group on `manager`; the caller is
 * responsible for updating the manager each frame. After the fade completes,
 * alpha stays at 1 until set by the caller.
 *
 * Returns the group that plays the fade; `isPlaying` becomes false when it ends.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    // Start from 0 right away so the panel never flashes at its previous alpha.
    panel.alpha = 0;

    const clip = createPropertyAnimationClip("fade-in", [
        {
            path: "alpha",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: durationMs / 1000, value: 1 },
            ],
        },
    ]);

    const group = createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        speedRatio: 1,
    });

    // Make sure the group is registered with this manager exactly once.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }
    playAnimation(group);

    return group;
}
