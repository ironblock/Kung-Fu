import {
    getAnimationGroups,
    removeAnimationGroup,
    stopAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Two dotted property paths overlap when one equals the other or one is an
 * ancestor of the other (e.g. "position" overlaps "position.x", but
 * "position.x" does not overlap "position.y").
 */
function pathsOverlap(a: string, b: string): boolean {
    return a === b || a.startsWith(b + ".") || b.startsWith(a + ".");
}

/**
 * True if the group writes, or may write, the given property of the given target.
 * Checks both the declared targeted animations and the runtime property-mixer
 * tracks, since the mixer is what actually writes blended values.
 */
function groupAnimatesProperty(group: AnimationGroup, target: object, path: string): boolean {
    for (const anim of group.targetedAnimations) {
        if (anim.target === target && pathsOverlap(anim.path, path)) {
            return true;
        }
    }

    const mixer = group._propertyMixer;
    if (mixer) {
        for (const track of mixer[0]) {
            if (track.mixTarget() === target && pathsOverlap(track.mixProperty, path)) {
                return true;
            }
        }
    }

    return false;
}

/**
 * Stops and detaches every group on `manager` that animates `path` of `target`
 * (or a parent/child of that path). All other groups are left untouched.
 * After this returns, nothing on the manager writes to that property.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    if (path.length === 0) {
        throw new Error("releaseProperty: path must not be empty");
    }

    // Copy first: removing groups mutates the list we are iterating over.
    const groups = [...getAnimationGroups(manager)];
    for (const group of groups) {
        if (groupAnimatesProperty(group, target, path)) {
            stopAnimation(group);
            removeAnimationGroup(manager, group);
        }
    }
}
