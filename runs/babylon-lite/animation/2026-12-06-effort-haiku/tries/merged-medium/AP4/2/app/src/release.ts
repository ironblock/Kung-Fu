import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

function isObjectLike(value: unknown): value is object {
    return value !== null && (typeof value === "object" || typeof value === "function");
}

// Walks every part of the path except the last one, starting at `target`.
// Returns the object that owns the last part, or undefined if the chain is broken.
function resolveOwner(target: object, parts: readonly string[]): object | undefined {
    let current: unknown = target;
    for (let i = 0; i < parts.length - 1; i++) {
        if (!isObjectLike(current)) {
            return undefined;
        }
        current = (current as Record<string, unknown>)[parts[i]];
    }
    return isObjectLike(current) ? current : undefined;
}

// True if the group has a property track that writes `path` on `target`.
// `owner` is the object currently owning the last part of the path.
function groupWritesProperty(
    group: AnimationGroup,
    target: object,
    path: string,
    owner: object,
    last: string
): boolean {
    // Live check: the mixer tracks look up their owner on every write, so this
    // follows replaced sub-objects (e.g. target.position = new Vector3()).
    const mixer = group._propertyMixer;
    if (mixer) {
        for (const track of mixer[0]) {
            let trackOwner: unknown;
            try {
                trackOwner = track.mixTarget();
            } catch {
                // A track whose owner has vanished cannot be matched; skip it.
                continue;
            }
            if (trackOwner === owner && track.mixProperty === last) {
                return true;
            }
            // Fallback in case mixProperty holds the full path from the root.
            if (trackOwner === target && track.mixProperty === path) {
                return true;
            }
        }
    }

    // Static check against the recorded targets, in case the mixer is not present.
    for (const targeted of group.targetedAnimations) {
        if (targeted.target === owner && targeted.path === last) {
            return true;
        }
        if (targeted.target === target && targeted.path === path) {
            return true;
        }
    }

    return false;
}

/**
 * Stops every animation group on `manager` that writes the property `path`
 * (dotted from `target`, e.g. "position.x") so that nothing on the manager
 * writes to that property afterwards. Other groups are left untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    if (parts.some((part) => part.length === 0)) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }
    const last = parts[parts.length - 1];

    const owner = resolveOwner(target, parts);
    if (owner === undefined) {
        // The path does not resolve right now, so no group can write it through the live lookup.
        return;
    }

    // Copy first so stopping groups cannot disturb the iteration.
    for (const group of [...getAnimationGroups(manager)]) {
        if (groupWritesProperty(group, target, path, owner, last)) {
            // A stopped group takes no part in updates, even under weighted blending.
            // pauseAnimation is not enough: paused groups of weight < 1 still write.
            stopAnimation(group);
        }
    }
}
