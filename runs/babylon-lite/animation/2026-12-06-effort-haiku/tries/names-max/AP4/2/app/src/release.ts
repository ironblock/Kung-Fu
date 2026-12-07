import {
    getAnimationGroups,
    stopAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/** Splits a dotted path into segments. Empty segments ("", "a..b") are rejected. */
function splitPath(path: string): string[] {
    const segments = path.split(".");
    if (segments.some((segment) => segment.length === 0)) {
        throw new Error(`Invalid property path: "${path}"`);
    }
    return segments;
}

/**
 * Two paths overlap when one is a segment-wise prefix of the other (equal paths included):
 * writing "position" changes "position.x", and writing "position.x" changes "position".
 * Whole segments are compared, so "position.x" does not overlap "position.xy".
 */
function pathsOverlap(a: readonly string[], b: readonly string[]): boolean {
    const shared = Math.min(a.length, b.length);
    for (let i = 0; i < shared; i++) {
        if (a[i] !== b[i]) {
            return false;
        }
    }
    return true;
}

function animatesOverlappingPath(group: AnimationGroup, target: object, segments: readonly string[]): boolean {
    return group.targetedAnimations.some(
        (animation) => animation.target === target && pathsOverlap(animation.path.split("."), segments),
    );
}

/**
 * Stops every group on `manager` that animates `path` of `target`, or a path overlapping it.
 * Groups on other objects, and groups whose paths do not overlap `path`, are left untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const segments = splitPath(path);
    // Copy the list so that stopping a group cannot disturb the iteration.
    for (const group of getAnimationGroups(manager).slice()) {
        if (animatesOverlappingPath(group, target, segments)) {
            stopAnimation(group);
        }
    }
}
