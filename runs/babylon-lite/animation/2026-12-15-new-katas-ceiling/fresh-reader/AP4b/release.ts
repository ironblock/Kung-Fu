import { getAnimationGroups, stopAnimation } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

type Bag = Record<string, unknown>;

function isObj(v: unknown): v is Bag {
    return (typeof v === "object" && v !== null) || typeof v === "function";
}

// True if `needle` is reachable below `root` (a few levels deep).
function isBelow(root: unknown, needle: object, depth: number, seen: Set<unknown>): boolean {
    if (!isObj(root) || depth <= 0 || seen.has(root)) {
        return false;
    }
    seen.add(root);
    for (const key in root) {
        let child: unknown;
        try {
            child = root[key];
        } catch {
            continue;
        }
        if (child === needle || isBelow(child, needle, depth - 1, seen)) {
            return true;
        }
    }
    return false;
}

export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const parts = path.split(".");
    // owners[i] is the object that owns parts[i]
    const owners: unknown[] = [];
    let cur: unknown = target;
    for (let i = 0; i < parts.length; i++) {
        if (!isObj(cur)) {
            return;
        }
        owners.push(cur);
        cur = cur[parts[i]];
    }
    const released = cur; // current value of the property itself

    const hits = getAnimationGroups(manager).filter((group) =>
        group.targetedAnimations.some((ta) => {
            const t = ta.target;
            if (t === undefined) {
                return false;
            }
            // same property, or a property that contains it (e.g. "position" when releasing "position.x")
            for (let i = 0; i < parts.length; i++) {
                if (owners[i] === t && parts[i] === ta.path) {
                    return true;
                }
            }
            // a property inside the released one (e.g. "position.x" when releasing "position")
            return isBelow(released, t, 3, new Set());
        })
    );

    for (const group of hits.slice()) {
        stopAnimation(group);
    }
}
