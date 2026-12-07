import {
    getAnimationGroups,
    stopAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Stops every animation group on `manager` that writes to the property at the
 * dotted `path` of `target`, so that nothing on the manager writes to it afterwards.
 * Groups that animate other slots are left untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    if (parts.some((part) => part.length === 0)) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }

    // The object that owns the final property slot, resolved now so that
    // a replaced intermediate object (e.g. a new target.position) is followed.
    const prop = parts[parts.length - 1];
    let owner: unknown = target;
    for (let i = 0; i < parts.length - 1; i++) {
        if (owner === null || owner === undefined) {
            return; // nothing can be written at this path right now
        }
        owner = (owner as Record<string, unknown>)[parts[i]];
    }
    if (owner === null || (typeof owner !== "object" && typeof owner !== "function")) {
        return;
    }

    for (const group of getAnimationGroups(manager) as readonly AnimationGroup[]) {
        // Each track reports the object that owns its last path part, and that part.
        const animatesSlot = group.targetedAnimations.some(
            (t) => t.target === owner && t.path === prop,
        );
        if (animatesSlot && !group._stopped) {
            stopAnimation(group);
        }
    }
}
