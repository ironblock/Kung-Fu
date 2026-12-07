import {
    getAnimationGroups,
    removeAnimationGroup,
    stopAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

// Returns true if the group has a targeted animation or a property-mixer track
// that writes `path` on exactly `target`.
function groupAnimatesProperty(group: AnimationGroup, target: object, path: string): boolean {
    for (const ta of group.targetedAnimations) {
        if (ta.target === target && ta.path === path) {
            return true;
        }
    }

    const mixer = group._propertyMixer;
    if (mixer) {
        for (const track of mixer[0]) {
            if (track.mixProperty === path && track.mixTarget() === target) {
                return true;
            }
        }
    }

    return false;
}

/**
 * Takes manual control of `target[path]` (dotted path, e.g. "position.x").
 * Every group on `manager` that animates that exact property of that exact
 * object is stopped and removed from the manager, so nothing on the manager
 * writes to it afterwards. Other groups are left untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    // Snapshot first: removing groups mutates the manager's list.
    const groups = [...getAnimationGroups(manager)];

    for (const group of groups) {
        if (groupAnimatesProperty(group, target, path)) {
            stopAnimation(group);
            removeAnimationGroup(manager, group);
        }
    }
}
