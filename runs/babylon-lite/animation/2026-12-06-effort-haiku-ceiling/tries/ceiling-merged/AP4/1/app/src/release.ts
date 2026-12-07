import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/** A property location: `owner[key]`. */
interface Slot {
    readonly owner: object;
    readonly key: string;
}

function isObjectLike(value: unknown): value is object {
    return (typeof value === "object" && value !== null) || typeof value === "function";
}

function read(owner: object, key: string): unknown {
    return (owner as Record<string, unknown>)[key];
}

/**
 * Follows a dotted path from `root` to the object owning its last part.
 * Returns undefined if a part before the last does not hold an object.
 */
function resolveSlot(root: unknown, path: string): Slot | undefined {
    const parts = path.split(".");
    let owner: unknown = root;
    for (let i = 0; i < parts.length - 1; i++) {
        if (!isObjectLike(owner)) return undefined;
        owner = read(owner, parts[i]);
    }
    return isObjectLike(owner) ? { owner, key: parts[parts.length - 1] } : undefined;
}

/** The property locations a property group writes, one or more per track. */
function* writtenSlots(group: AnimationGroup): Generator<Slot> {
    // A property group lists { target, path } per track, where target is the
    // object owning the last path part and path is that part, so "position.x"
    // on a mesh gives { target: mesh.position, path: "x" }, whatever object
    // the group was created on.
    for (const anim of group.targetedAnimations) {
        const slot = resolveSlot(anim.target, anim.path);
        if (slot) yield slot;
    }

    // The group's runtime tracks (declared on AnimationGroup, not documented)
    // look the owner up again on every write. Checking them too catches a
    // group whose path now leads to a different object (e.g. mesh.position
    // was replaced after the group was made), which targetedAnimations
    // would still list under the old object.
    const tracks: unknown = group._propertyMixer?.[0];
    if (!Array.isArray(tracks)) return;
    for (const track of tracks as unknown[]) {
        if (!isObjectLike(track)) continue;
        const mixTarget = read(track, "mixTarget");
        const mixProperty = read(track, "mixProperty");
        if (typeof mixTarget !== "function" || typeof mixProperty !== "string") continue;
        let owner: unknown;
        try {
            owner = mixTarget.call(track);
        } catch {
            continue;
        }
        const slot = resolveSlot(owner, mixProperty);
        if (slot) yield slot;
    }
}

/** Whether a track writing `slot` writes any part of the released property. */
function writesInto(slot: Slot, released: Slot, releasedValue: unknown): boolean {
    // The property itself.
    if (slot.owner === released.owner && slot.key === released.key) return true;

    const held = read(slot.owner, slot.key);

    // The whole object that holds the property: a track on "position" writes
    // the vector through set() or its x/y/z/w fields, so it writes
    // "position.x" too.
    if (held === released.owner) return true;

    // Part of the property's value: a track on "position.x" while "position"
    // is released, or another path to the same object.
    if (isObjectLike(releasedValue) && (slot.owner === releasedValue || held === releasedValue)) {
        return true;
    }

    return false;
}

/**
 * Stops every group on `manager` that writes the property of `target` named
 * by the dotted `path` (e.g. "position.x"), so that afterwards nothing on the
 * manager writes it. Groups that write only other properties, or the same
 * property of other objects, are left as they are.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    if (path.split(".").some((part) => part === "")) {
        throw new TypeError(`releaseProperty: invalid property path "${path}"`);
    }
    const released = resolveSlot(target, path);
    if (!released) {
        throw new TypeError(`releaseProperty: "${path}" does not lead to a property of the target`);
    }
    const releasedValue = read(released.owner, released.key);

    // getAnimationGroups returns the manager's live array, so iterate a copy.
    for (const group of [...getAnimationGroups(manager)]) {
        for (const slot of writtenSlots(group)) {
            if (writesInto(slot, released, releasedValue)) {
                // stopAnimation rather than pausing: with property blending, a
                // paused group of weight below 1 still writes its weighted
                // value every update, while a stopped group takes no part.
                // It also stays on the manager, so its owner can play it again.
                stopAnimation(group);
                break;
            }
        }
    }
}
