import {
    addAnimationTask,
    createAnimationTask,
    getAnimationGroups,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface ActiveHandOver {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    started: boolean;
    elapsedMs: number;
}

interface HandOverDriver {
    readonly task: AnimationTask;
    readonly active: ActiveHandOver[];
}

// One driver task per manager. It is added lazily and kept for the life of the manager.
const drivers = new WeakMap<AnimationManager, HandOverDriver>();

/**
 * Returns the share of `to` for this frame.
 * The first frame after handOver is always 0 (from alone); the clock starts there.
 */
function advance(h: ActiveHandOver, deltaMs: number): number {
    if (!h.started) {
        h.started = true;
        return 0;
    }
    const dt = Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;
    h.elapsedMs += dt;
    if (h.elapsedMs >= h.durationMs) {
        return 1;
    }
    return h.elapsedMs / h.durationMs;
}

function createDriver(manager: AnimationManager): HandOverDriver {
    const active: ActiveHandOver[] = [];
    const task = createAnimationTask((_manager, deltaMs) => {
        for (let i = active.length - 1; i >= 0; i--) {
            const h = active[i];
            const share = advance(h, deltaMs);
            setAnimationWeight(h.from, 1 - share);
            setAnimationWeight(h.to, share);
            if (share >= 1) {
                active.splice(i, 1);
            }
        }
    });
    addAnimationTask(manager, task);
    return { task, active };
}

function getDriver(manager: AnimationManager): HandOverDriver {
    const existing = drivers.get(manager);
    if (existing && manager.animations.includes(existing.task)) {
        return existing;
    }
    const created = createDriver(manager);
    drivers.set(manager, created);
    return created;
}

/**
 * Hands the object's property over from `from` to `to` over `durationMs`.
 *
 * - The next frame shows `from` alone, whatever its length.
 * - Then the share of `to` grows linearly with time, measured from that first frame,
 *   until `durationMs` has passed, after which `to` alone is shown.
 * - Both groups keep playing and stay on the manager.
 * - Calling again (including the reverse direction, or mid-hand-over) cancels any
 *   hand-over that involves either group, and starts the new one from its `from` alone.
 *
 * Requires weighted property blending to be enabled on the manager already.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (from === to) {
        throw new Error("handOver: from and to must be different groups");
    }
    if (!(Number.isFinite(durationMs) && durationMs >= 0)) {
        throw new RangeError(`handOver: durationMs must be a finite number >= 0, got ${durationMs}`);
    }
    const owned = getAnimationGroups(manager);
    if (!owned.includes(from) || !owned.includes(to)) {
        throw new Error("handOver: both groups must be attached to this manager");
    }

    const driver = getDriver(manager);

    // Cancel earlier hand-overs that touch either group. Groups they involved that are
    // not part of this hand-over drop to weight 0, so the shares of the remaining groups
    // still add up to the whole.
    for (let i = driver.active.length - 1; i >= 0; i--) {
        const old = driver.active[i];
        const touches = old.from === from || old.from === to || old.to === from || old.to === to;
        if (!touches) {
            continue;
        }
        driver.active.splice(i, 1);
        for (const g of [old.from, old.to]) {
            if (g !== from && g !== to) {
                setAnimationWeight(g, 0);
            }
        }
    }

    // Applied now, so the next frame already shows `from` alone.
    setAnimationWeight(from, 1);
    setAnimationWeight(to, 0);

    driver.active.push({ from, to, durationMs, started: false, elapsedMs: 0 });
}
