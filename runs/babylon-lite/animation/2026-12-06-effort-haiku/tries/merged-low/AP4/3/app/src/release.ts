import { getAnimationGroups, stopAnimation, type AnimationManager } from "@babylonjs/lite";

/**
 * Stops every animation group on `manager` that writes the dotted property
 * `path` of `target`, so that nothing on the manager writes to it afterwards.
 * Groups animating other properties (of this object or of others) are untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    if (parts.length === 0 || parts.some((p) => p.length === 0)) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }
    const leaf = parts[parts.length - 1];

    // Resolve the object that owns the leaf property, following the path from `target`
    // at call time (the owner may have been replaced since the group was created).
    let owner: unknown = target;
    for (let i = 0; i < parts.length - 1; i++) {
        if (owner === null || typeof owner !== "object") {
            owner = undefined;
            break;
        }
        owner = (owner as Record<string, unknown>)[parts[i]];
    }
    if (owner === null || typeof owner !== "object") {
        // The property's owner does not currently exist, so no group can be writing it
        // through a valid path here.
        return;
    }

    // Copy first: stopping does not change the list, but this keeps the loop independent of it.
    const groups = [...getAnimationGroups(manager)];
    for (const group of groups) {
        const animatesProperty = group.targetedAnimations.some(
            (ta) => ta.target === owner && ta.path === leaf,
        );
        if (animatesProperty) {
            stopAnimation(group);
        }
    }
}
