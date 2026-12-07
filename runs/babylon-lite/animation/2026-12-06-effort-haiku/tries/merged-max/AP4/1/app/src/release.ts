import {
    getAnimationGroups,
    stopAnimation,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/** The released property: `owner[key]`, which currently holds `value`. */
interface PropertySlot {
    readonly owner: object;
    readonly key: string;
    readonly value: unknown;
}

/**
 * Stops every group on `manager` that writes `target.<path>`, so that nothing on the manager
 * writes that property once this returns. Other groups are left alone. Stopped groups stay on
 * the manager; playing one again starts it from its start time.
 *
 * Throws if `path` is malformed or does not lead to an object on `target`.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    const key = parts.pop();
    if (key === undefined || key === "" || parts.includes("")) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }
    const owner = resolveOwner(target, parts, path);
    const slot: PropertySlot = { owner, key, value: (owner as Record<string, unknown>)[key] };

    // Check every group before stopping any, so an exception leaves them all as they were.
    // Stop rather than pause: under blending a paused group still writes its weighted value,
    // while a stopped group takes no part.
    const affected = getAnimationGroups(manager).filter((group) => groupWritesSlot(group, slot));
    for (const group of affected) {
        stopAnimation(group);
    }
}

/** Walks `parents` down from `root`; the result is the object that owns the last part. */
function resolveOwner(root: object, parents: readonly string[], path: string): object {
    let current: unknown = root;
    for (const part of parents) {
        current = isObject(current) ? (current as Record<string, unknown>)[part] : undefined;
    }
    if (!isObject(current)) {
        throw new Error(`releaseProperty: "${path}" has no object at "${parents.join(".")}"`);
    }
    return current;
}

/**
 * Whether one of the group's tracks writes the released property. Each track is checked both by
 * its `targetedAnimations` entry and by the mixer track it writes through, since the owner recorded
 * in the first may be older than a replaced `target.position`.
 */
function groupWritesSlot(group: AnimationGroup, slot: PropertySlot): boolean {
    for (const animated of group.targetedAnimations) {
        if (writesSlot(animated.target, animated.path, slot)) return true;
    }
    for (const track of group._propertyMixer?.[0] ?? []) {
        if (writesSlot(track.mixTarget(), track.mixProperty, slot)) return true;
    }
    return false;
}

/**
 * Whether a track that writes `key` on `owner` writes the released property: the same slot; a
 * slot inside the released value (`position.x` when releasing `position`); or a multi-value track
 * on the property that holds the released owner (`position` when releasing `position.x`).
 */
function writesSlot(owner: unknown, key: string, slot: PropertySlot): boolean {
    if (!isObject(owner)) return false;
    if (owner === slot.owner && key === slot.key) return true;
    if (owner === slot.value) return true;
    return (owner as Record<string, unknown>)[key] === slot.owner;
}

function isObject(value: unknown): value is object {
    return (typeof value === "object" && value !== null) || typeof value === "function";
}
