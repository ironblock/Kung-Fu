import {
    getAnimationGroups,
    stopAnimation,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Stops every animation group on `manager` that animates the property
 * `path` (e.g. "position.x") of `target`, so nothing on the manager writes
 * that property afterwards. Groups animating other properties or other
 * objects are left untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    // Collect first so stopping does not disturb the iteration.
    const toStop = getAnimationGroups(manager).filter((group) =>
        group.targetedAnimations.some((ta) => ta.target === target && ta.path === path)
    );

    for (const group of toStop) {
        stopAnimation(group);
    }
}
