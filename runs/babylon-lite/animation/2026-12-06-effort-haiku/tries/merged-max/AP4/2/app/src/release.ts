import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/** Whether a track that writes `owner[key]` writes the property being released. */
type WritesProperty = (owner: object, key: string, multiValue: boolean) => boolean;

function isObjectLike(value: unknown): value is object {
    return (typeof value === "object" || typeof value === "function") && value !== null;
}

/**
 * Stops every group on `manager` that writes the property at `path` of `target`, so that once
 * this returns nothing on the manager writes that property. All other groups are left alone.
 *
 * A group is stopped if one of its tracks writes any part of the property:
 * - a single-value track on the property itself, on a field along the path to it (which would
 *   replace that field), or on a field of the property's value (e.g. `position.x` when releasing
 *   `position`);
 * - a multi-value track (set(...), or x/y/z/w) whose value is the property's value or the
 *   property's owner (e.g. a `position` track when releasing `position.x`).
 *
 * Owners are compared by identity against the current object graph, so a replaced intermediate
 * object is followed. Writes two or more levels inside the property's value are not detected,
 * because a group does not record the full path of each track.
 *
 * Groups are stopped rather than paused: under property blending a paused group with a weight
 * below 1 still writes its share on each update, while a stopped group takes no part.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const keys = path.split(".");
    if (keys.some((key) => key === "")) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }

    // links[i] is keys[i] read from the object reached after i steps, so the last link owns the
    // property. If the path does not fully resolve, links stops early and value is undefined.
    const links: { readonly owner: object; readonly key: string }[] = [];
    let current: unknown = target;
    for (const key of keys) {
        if (!isObjectLike(current)) break;
        links.push({ owner: current, key });
        current = (current as Record<string, unknown>)[key];
    }
    const value = links.length === keys.length ? current : undefined;
    const parent = links.length > 0 ? links[links.length - 1].owner : undefined;

    const writesProperty: WritesProperty = (owner, key, multiValue) => {
        if (multiValue) {
            // The track calls set(...) on owner[key], or writes its x/y/z/w, so it writes the
            // components of that object.
            const written = (owner as Record<string, unknown>)[key];
            return isObjectLike(written) && (written === value || written === parent);
        }
        return owner === value || links.some((link) => link.owner === owner && link.key === key);
    };

    for (const group of [...getAnimationGroups(manager)]) {
        if (groupWritesProperty(group, writesProperty)) {
            stopAnimation(group);
        }
    }
}

function groupWritesProperty(group: AnimationGroup, writesProperty: WritesProperty): boolean {
    const tracks = group._propertyMixer?.[0];
    if (tracks !== undefined) {
        return tracks.some((track) => {
            // mixTarget looks the owner up on every write, so this is the object the track writes now.
            const owner = currentOwner(track);
            return isObjectLike(owner) && writesProperty(owner, track.mixProperty, track.stride > 1);
        });
    }
    // Without a runtime mixer, use the owner recorded at creation. Its target owns the last part
    // of the path, and that part is the key.
    return group.targetedAnimations.some((entry) => {
        const owner = entry.target;
        if (!isObjectLike(owner)) return false;
        const current = (owner as Record<string, unknown>)[entry.path];
        return writesProperty(owner, entry.path, isObjectLike(current));
    });
}

function currentOwner(track: { readonly mixTarget: () => object }): unknown {
    try {
        return track.mixTarget();
    } catch {
        // The track's path is broken right now, so there is no owner to match against.
        return undefined;
    }
}
