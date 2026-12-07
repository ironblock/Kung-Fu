import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Stops every property-animation group on `manager` that animates the property
 * at `path` (dotted, from `target`, e.g. "position.x") so that nothing on the
 * manager writes to it afterwards. Other groups are left alone.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    if (parts.some((p) => p === "")) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }
    const last = parts[parts.length - 1];

    // Resolve the object that owns the final path part, as it is now.
    let parent: unknown = target;
    for (const part of parts.slice(0, -1)) {
        if (parent === null || parent === undefined) break;
        parent = (parent as Record<string, unknown>)[part];
    }
    const owner = parent === null || parent === undefined ? undefined : (parent as object);

    // Copy first: stopping a group does not change the list, but be safe.
    const groups: readonly AnimationGroup[] = [...getAnimationGroups(manager)];
    for (const group of groups) {
        if (groupAnimatesProperty(group, target, owner, path, last)) {
            stopAnimation(group);
        }
    }
}

function groupAnimatesProperty(
    group: AnimationGroup,
    target: object,
    owner: object | undefined,
    path: string,
    last: string,
): boolean {
    // Targeted list: entries are { target: owner of last part, path: last part }.
    for (const entry of group.targetedAnimations) {
        if (owner !== undefined && entry.target === owner && entry.path === last) {
            return true;
        }
        if (entry.target === target && entry.path === path) {
            return true;
        }
    }

    // Property mixer tracks resolve their owner on every write, so they follow
    // replaced sub-objects. Check them as well.
    const tracks = group._propertyMixer?.[0] ?? [];
    for (const track of tracks) {
        let trackOwner: object | undefined;
        try {
            trackOwner = track.mixTarget();
        } catch {
            continue;
        }
        if (owner !== undefined && trackOwner === owner && track.mixProperty === last) {
            return true;
        }
        if (trackOwner === target && track.mixProperty === path) {
            return true;
        }
    }
    return false;
}
