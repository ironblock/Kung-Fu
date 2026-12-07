import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, TargetedAnimation } from "@babylonjs/lite";

/**
 * Resolves a dotted path from `target` to the object that owns its last part,
 * and returns that owner together with the last part. Returns undefined if an
 * intermediate part is missing.
 */
function resolveOwner(target: object, path: string): { owner: object; key: string } | undefined {
    const parts = path.split(".");
    const key = parts[parts.length - 1];
    let owner: unknown = target;
    for (let i = 0; i < parts.length - 1; i++) {
        if (owner === null || typeof owner !== "object") {
            return undefined;
        }
        owner = (owner as Record<string, unknown>)[parts[i]];
    }
    if (owner === null || typeof owner !== "object") {
        return undefined;
    }
    return { owner, key };
}

/** True if this track writes the property `key` on `owner` (a property-animation track). */
function tracksProperty(entry: TargetedAnimation, owner: object, key: string): boolean {
    return entry.nodeIndex === undefined && entry.target === owner && entry.path === key;
}

/**
 * Stops every group on `manager` that animates the property at `path` of `target`,
 * so that nothing on the manager writes to that property afterwards. Other groups
 * are left running.
 *
 * A group can only be stopped as a whole. If a group animates this property and
 * also any other property, stopping it would stop those too, so this throws
 * before changing anything instead.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const resolved = resolveOwner(target, path);
    if (!resolved) {
        return; // Nothing can animate a path that does not exist.
    }
    const { owner, key } = resolved;

    const matching: AnimationGroup[] = [];
    for (const group of getAnimationGroups(manager)) {
        const entries = group.targetedAnimations;
        const hits = entries.filter((e) => tracksProperty(e, owner, key));
        if (hits.length === 0) {
            continue;
        }
        if (hits.length !== entries.length) {
            throw new Error(
                `releaseProperty: group "${group.name}" also animates other properties, ` +
                    `so it cannot be stopped without affecting them.`
            );
        }
        matching.push(group);
    }

    for (const group of matching) {
        stopAnimation(group);
    }
}
