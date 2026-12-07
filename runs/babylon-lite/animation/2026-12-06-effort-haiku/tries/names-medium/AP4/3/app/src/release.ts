import {
    getAnimationGroups,
    removeAnimationGroup,
    stopAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * True when two dotted property paths touch the same value: they are equal,
 * or one is a parent of the other (e.g. "position" and "position.x").
 * Siblings such as "position.x" and "position.y" do not overlap.
 */
function pathsOverlap(a: string, b: string): boolean {
    return a === b || a.startsWith(b + ".") || b.startsWith(a + ".");
}

/** True when the group writes to `path` on `target`, directly or through a weighted property mixer. */
function groupAnimatesProperty(group: AnimationGroup, target: object, path: string): boolean {
    for (const ta of group.targetedAnimations) {
        if (ta.target === target && pathsOverlap(ta.path, path)) {
            return true;
        }
    }

    // Blended (weighted) property groups carry their tracks in the mixer;
    // element 0 of the mixer tuple is the track list.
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
 * Stops every animation group on `manager` that writes to `path` on `target`,
 * so that nothing on the manager writes to that property afterwards.
 * Other groups are left untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    // Copy first: removing a group may mutate the list we are iterating.
    const groups = getAnimationGroups(manager).slice();

    for (const group of groups) {
        if (!groupAnimatesProperty(group, target, path)) {
            continue;
        }
        stopAnimation(group);
        removeAnimationGroup(manager, group);
    }
}
