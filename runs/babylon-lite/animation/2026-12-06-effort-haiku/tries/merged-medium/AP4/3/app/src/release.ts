import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/** Walks the given property names from `root`, returning undefined if any link is missing. */
function resolveOwner(root: object, parts: readonly string[]): unknown {
    let current: unknown = root;
    for (const part of parts) {
        if (current === null || current === undefined) {
            return undefined;
        }
        current = (current as Record<string, unknown>)[part];
    }
    return current;
}

/**
 * True if the group writes the property identified by (owner, key), where `owner` is the
 * object holding the property and `key` is its last path segment.
 */
function groupAnimatesProperty(group: AnimationGroup, owner: object, key: string, path: string): boolean {
    const mixer = group._propertyMixer;
    if (mixer) {
        // Live lookup: mixTarget() resolves the owner at write time, so replaced
        // intermediate objects are followed.
        return mixer[0].some((track) => {
            if (track.mixProperty !== key && track.mixProperty !== path) {
                return false;
            }
            try {
                return track.mixTarget() === owner;
            } catch {
                // Owner no longer exists, so this track cannot write the property.
                return false;
            }
        });
    }
    // Not yet built: fall back to the public targeted-animation list.
    return group.targetedAnimations.some(
        (t) => (t.path === key || t.path === path) && t.target === owner,
    );
}

/**
 * Stops every group on `manager` that animates the property `path` of `target`
 * (a dotted path such as "position.x"). Other groups are left untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    if (parts.some((part) => part.length === 0)) {
        throw new Error(`Invalid property path: "${path}"`);
    }
    const key = parts[parts.length - 1];

    const owner = resolveOwner(target, parts.slice(0, -1));
    if (owner === null || (typeof owner !== "object" && typeof owner !== "function")) {
        return;
    }

    // Copy first so stopping cannot disturb iteration.
    const groups = [...getAnimationGroups(manager)];
    for (const group of groups) {
        if (groupAnimatesProperty(group, owner as object, key, path)) {
            stopAnimation(group);
        }
    }
}
