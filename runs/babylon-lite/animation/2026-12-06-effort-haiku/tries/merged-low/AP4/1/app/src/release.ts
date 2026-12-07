import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/** How deep to look inside a released value for groups writing to its fields. */
const SUBTREE_DEPTH = 4;

interface PropertyWrite {
    readonly owner: unknown;
    readonly prop: string;
}

function child(obj: unknown, key: string): unknown {
    if (obj === null || obj === undefined) return undefined;
    return (obj as Record<string, unknown>)[key];
}

function collectSubtree(root: object, into: Set<object>, depth: number): void {
    if (depth < 0 || into.has(root)) return;
    into.add(root);
    if (ArrayBuffer.isView(root)) return;
    for (const key of Object.keys(root)) {
        let value: unknown;
        try {
            value = (root as Record<string, unknown>)[key];
        } catch {
            continue;
        }
        if (value !== null && typeof value === "object") {
            collectSubtree(value, into, depth - 1);
        }
    }
}

/** The (owner object, property name) pairs a group writes to. */
function groupWrites(group: { _propertyMixer?: unknown; targetedAnimations: readonly { target?: object; path: string }[] }): PropertyWrite[] {
    const mixer = (group as { _propertyMixer?: { readonly [0]: readonly { mixTarget(): object; mixProperty: string }[] } })._propertyMixer;
    if (mixer) {
        // mixTarget() resolves the owner live, so replaced intermediate objects are followed.
        return mixer[0].map((t) => ({ owner: t.mixTarget(), prop: t.mixProperty }));
    }
    return group.targetedAnimations.map((ta) => ({ owner: ta.target, prop: ta.path }));
}

/**
 * Stops every group on `manager` that writes to `target.<path>`, so nothing on the
 * manager writes that property afterwards. Groups for other properties keep playing.
 *
 * A group is also stopped when it writes to an ancestor of the path (replacing the
 * object that holds the property) or to something inside the property's value.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    if (parts.length === 0 || parts.some((p) => p.length === 0)) {
        throw new Error(`releaseProperty: invalid property path "${path}"`);
    }
    const last = parts[parts.length - 1];

    // Walk to the object that owns the last part, remembering the ancestor links.
    const ancestors: Array<readonly [unknown, string]> = [];
    let owner: unknown = target;
    for (const part of parts.slice(0, -1)) {
        ancestors.push([owner, part]);
        owner = child(owner, part);
    }

    // Everything inside the released value; writes into it also count.
    const subtree = new Set<object>();
    const value = child(owner, last);
    if (value !== null && typeof value === "object") {
        collectSubtree(value, subtree, SUBTREE_DEPTH);
    }

    const affects = (w: PropertyWrite): boolean => {
        if (w.owner === null || typeof w.owner !== "object") return false;
        if (w.owner === owner && w.prop === last) return true;
        for (const [o, p] of ancestors) {
            if (w.owner === o && w.prop === p) return true;
        }
        return subtree.has(w.owner);
    };

    // Copy first: the list is live and we only stop groups here.
    for (const group of [...getAnimationGroups(manager)]) {
        if (groupWrites(group).some(affects)) {
            stopAnimation(group);
        }
    }
}
