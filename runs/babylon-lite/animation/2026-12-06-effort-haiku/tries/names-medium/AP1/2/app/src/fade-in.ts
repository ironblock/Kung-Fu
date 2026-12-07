import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    playAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Fades `panel.alpha` from 0 to 1, linearly, over `durationMs` milliseconds.
 *
 * The fade is a property animation on `manager`. Once it finishes, the
 * group stops (`isPlaying` becomes false) and alpha is left at 1 until the
 * caller changes it. Each call creates its own group, so several panels can
 * fade at the same time on one manager.
 */
export function fadeIn(manager: AnimationManager, panel: { alpha: number }, durationMs: number): AnimationGroup {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`fadeIn: durationMs must be a positive number, got ${durationMs}`);
    }

    // Start from fully transparent, regardless of the previous alpha.
    panel.alpha = 0;

    // Keys are expressed in milliseconds: frame == ms, with frameRate 1000.
    const clip = createPropertyAnimationClip(
        "fade-in",
        [
            {
                path: "alpha",
                interpolation: "linear",
                frameRate: 1000,
                keys: [
                    { frame: 0, value: 0 },
                    { frame: durationMs, value: 1 },
                ],
            },
        ],
        { frameRate: 1000 },
    );

    const group = createPropertyAnimationGroup(manager, panel, clip, {
        loop: false,
        speedRatio: 1,
    });

    // Register with the manager only if the factory did not already do so.
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }

    playAnimation(group);
    return group;
}
