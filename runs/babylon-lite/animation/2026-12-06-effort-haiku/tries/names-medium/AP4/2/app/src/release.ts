import {
    getAnimationGroups,
    removeAnimationGroup,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

type PropertyMixer = NonNullable<AnimationGroup["_propertyMixer"]>;
type PropertyMixerTrack = PropertyMixer[0][number];

/**
 * Stops every animation group on `manager` that writes to the property
 * `path` (a dotted path such as "position.x") of `target`, and removes those
 * groups from the manager. Afterwards nothing on the manager writes to that
 * property, so the caller can set it directly. Other groups are untouched.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const released = splitPath(path);
    if (released.some((segment) => segment === "")) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }

    // Snapshot first: we remove groups from the manager while looping.
    const groups = [...getAnimationGroups(manager)];
    for (const group of groups) {
        if (groupWritesProperty(group, target, released)) {
            stopAnimation(group);
            removeAnimationGroup(manager, group);
        }
    }
}

function splitPath(path: string): string[] {
    return path === "" ? [] : path.split(".");
}

/** True if a group writes to the released property of `target` in any way. */
function groupWritesProperty(group: AnimationGroup, target: object, released: readonly string[]): boolean {
    for (const ta of group.targetedAnimations) {
        if (ta.target !== undefined && writesReleased(target, released, ta.target, splitPath(ta.path))) {
            return true;
        }
    }
    const tracks: readonly PropertyMixerTrack[] = group._propertyMixer?.[0] ?? [];
    for (const track of tracks) {
        if (writesReleased(target, released, track.mixTarget(), splitPath(track.mixProperty))) {
            return true;
        }
    }
    return false;
}

/**
 * Does a write to property `prop` of object `obj` touch the released path on `target`?
 * Touching means one path is a prefix of the other (or they are equal).
 */
function writesReleased(
    target: object,
    released: readonly string[],
    obj: object,
    prop: readonly string[],
): boolean {
    // chain[k] is the object reached from `target` by the first k segments of `released`.
    const chain: unknown[] = [target];
    for (let k = 1; k <= released.length; k++) {
        chain.push(childOf(chain[k - 1], released[k - 1]));
    }

    // obj is target itself or one of the intermediate objects on the released path:
    // it writes `released[0..k)` + `prop`.
    for (let k = 0; k < chain.length; k++) {
        if (chain[k] === obj) {
            return isPrefixRelated([...released.slice(0, k), ...prop], released);
        }
    }

    // Otherwise obj can only touch the released path if it is a sub-object of the released node.
    const releasedNode = chain[chain.length - 1];
    return reachable(releasedNode, obj, 2, new Set<unknown>(chain.slice(0, -1)));
}

function childOf(node: unknown, key: string): unknown {
    return typeof node === "object" && node !== null ? (node as Record<string, unknown>)[key] : undefined;
}

function isPrefixRelated(a: readonly string[], b: readonly string[]): boolean {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
        if (a[i] !== b[i]) return false;
    }
    return true;
}

/** Depth-limited search for `obj` among the properties of `root`. */
function reachable(root: unknown, obj: object, depth: number, seen: Set<unknown>): boolean {
    if (root === obj) return true;
    if (depth === 0 || typeof root !== "object" || root === null || seen.has(root)) return false;
    seen.add(root);
    for (const value of Object.values(root)) {
        if (typeof value !== "object" || value === null || ArrayBuffer.isView(value)) continue;
        if (reachable(value, obj, depth - 1, seen)) return true;
    }
    return false;
}
