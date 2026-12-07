import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// Walks the object path `parts` from `target`, reading each part live, the same way
// the property writes do. Returns undefined if the path does not currently resolve.
function resolveOwner(target: object, parts: readonly string[]): object | undefined {
    let current: unknown = target;
    for (const part of parts) {
        if (current === null || current === undefined) return undefined;
        current = (current as Record<string, unknown>)[part];
    }
    return current !== null && (typeof current === "object" || typeof current === "function")
        ? (current as object)
        : undefined;
}

// True if the group writes `property` on `owner`. Checks the targets recorded at creation
// and, when the blending mixer exists, the live owner each mixer track resolves to.
function animatesProperty(group: AnimationGroup, owner: object, property: string): boolean {
    for (const entry of group.targetedAnimations) {
        if (entry.target === owner && entry.path === property) return true;
    }
    const mixer = group._propertyMixer;
    if (mixer) {
        for (const track of mixer[0]) {
            if (track.mixProperty !== property) continue;
            let mixOwner: object | undefined;
            try {
                mixOwner = track.mixTarget();
            } catch {
                continue;
            }
            if (mixOwner === owner) return true;
        }
    }
    return false;
}

/**
 * Stops every group on `manager` that animates the dotted property `path` of `target`
 * (for example "position.x" or "a.b.c"). Other groups are left running. Stopped groups
 * write nothing, including under weighted blending, so the property can be set freely.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    if (parts.some((part) => part === "")) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }
    const property = parts.pop() as string;

    const owner = resolveOwner(target, parts);
    if (owner === undefined) return;

    // Copy first so the loop does not depend on the live array.
    for (const group of [...getAnimationGroups(manager)]) {
        if (animatesProperty(group, owner, property)) {
            stopAnimation(group);
        }
    }
}
