import { getAnimationGroups, removeAnimationGroup, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/** Splits a dotted path such as "position.x" into segments. Empty paths and empty segments are rejected. */
function splitPath(path: string): string[] {
    const segments = path.split(".");
    if (segments.some((segment) => segment.length === 0)) {
        throw new RangeError(`Invalid property path: "${path}"`);
    }
    return segments;
}

/**
 * Two paths overlap when one is the same as the other or a dotted ancestor of it, because they then
 * write some of the same data. "position" overlaps "position.x"; "position.x" does not overlap
 * "position.y" or "position.xScale". The comparison is per segment, never by string prefix.
 */
function pathsOverlap(a: readonly string[], b: readonly string[]): boolean {
    const common = Math.min(a.length, b.length);
    for (let i = 0; i < common; i++) {
        if (a[i] !== b[i]) {
            return false;
        }
    }
    return true;
}

function animatesProperty(group: AnimationGroup, target: object, segments: readonly string[]): boolean {
    return group.targetedAnimations.some(
        (animation) => animation.target === target && pathsOverlap(animation.path.split("."), segments),
    );
}

/**
 * Releases a property from animation control. Every group on `manager` that animates `path` on
 * `target`, or an ancestor or descendant of that path, is stopped and removed from the manager.
 * Groups that animate other properties, or the same property of other objects, are left alone.
 * A matching group stops as a whole, including any other properties it animates.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const segments = splitPath(path);

    // filter() returns a new array, so removing groups in the loop below does not disturb the iteration.
    const affected = getAnimationGroups(manager).filter((group) => animatesProperty(group, target, segments));

    for (const group of affected) {
        stopAnimation(group);
        // Also detach the group, so the manager's update, including weight blending, no longer sees it.
        removeAnimationGroup(manager, group);
    }
}
