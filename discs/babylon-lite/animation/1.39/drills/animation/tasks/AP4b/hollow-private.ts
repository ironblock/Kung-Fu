// A student's answer, copied as it was from runs/babylon-lite/animation/2026-12-06-effort-haiku/tries/merged-max/AP4/3, which passed AP4. It reads the manager's private `_propertyMixer`.
import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

type AnimationGroup = ReturnType<typeof getAnimationGroups>[number];
type RuntimeTrack = NonNullable<AnimationGroup["_propertyMixer"]>[0][number];

/**
 * The property being released, resolved from its target at call time.
 * owners[i] is the object that holds parts[i] (owners[0] is the target), or undefined where
 * the path is broken. owner is the last of these, and value is target.<path>.
 */
interface ReleasedProperty {
    readonly parts: readonly string[];
    readonly owners: readonly (object | undefined)[];
    readonly owner: object | undefined;
    readonly value: unknown;
}

/**
 * Stops every group on `manager` that writes `target.<path>`, so that nothing on the manager
 * writes that property once this returns. Other groups keep running. A group is stopped as a
 * whole, so its other tracks stop too.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const released = resolveProperty(target, path);
    // Decide for every group before stopping any of them.
    const affected = getAnimationGroups(manager).filter((group) => groupWritesProperty(group, released));
    for (const group of affected) {
        // Stop, not pause: a paused group of weight below 1 still writes under property blending.
        stopAnimation(group);
    }
}

function resolveProperty(target: object, path: string): ReleasedProperty {
    const parts = path.split(".");
    if (parts.some((part) => part.length === 0)) {
        throw new Error(`releaseProperty: "${path}" is not a dotted property path`);
    }
    const owners: (object | undefined)[] = [];
    let current: unknown = target;
    for (const part of parts) {
        owners.push(isObjectLike(current) ? current : undefined);
        current = childOf(current, part);
    }
    return { parts, owners, owner: owners[owners.length - 1], value: current };
}

function groupWritesProperty(group: AnimationGroup, released: ReleasedProperty): boolean {
    const mixer = group._propertyMixer;
    if (mixer) {
        // Ask each track for its owner now. The library looks the owner up again on every
        // write, so an owner replaced since the group was made is the one that matters.
        return mixer[0].some((track) =>
            writesProperty(currentOwner(track), track.mixProperty, track.stride > 1, released),
        );
    }
    // Not a property group with runtime tracks: fall back to its public list of targets.
    return group.targetedAnimations.some((t) => writesProperty(t.target, t.path, false, released));
}

function currentOwner(track: RuntimeTrack): object | undefined {
    try {
        return track.mixTarget();
    } catch {
        // The path to this track's owner is broken right now, so the track cannot be matched.
        return undefined;
    }
}

/**
 * Whether a track writing owner[key] changes the released property.
 * A plain write replaces owner[key], so it matters when that slot is on the path.
 * A multi-component write (set(...), or x/y/z/w) changes the components of the object held in
 * owner[key], so it matters when that object is the released object or the released value.
 * Tracks whose owner is nested deeper inside the released value are not recognised.
 */
function writesProperty(
    owner: object | undefined,
    key: string,
    multi: boolean,
    released: ReleasedProperty,
): boolean {
    if (owner === undefined) {
        return false;
    }
    if (owner === released.value) {
        // A key of the released object itself.
        return true;
    }
    if (!multi) {
        // Replacing one of the slots on the path: the released slot, or one of its ancestors.
        return released.parts.some((part, i) => owner === released.owners[i] && key === part);
    }
    const held = childOf(owner, key);
    return isObjectLike(held) && (held === released.owner || held === released.value);
}

function childOf(parent: unknown, key: string): unknown {
    return isObjectLike(parent) ? (parent as Record<string, unknown>)[key] : undefined;
}

function isObjectLike(value: unknown): value is object {
    return (typeof value === "object" && value !== null) || typeof value === "function";
}
