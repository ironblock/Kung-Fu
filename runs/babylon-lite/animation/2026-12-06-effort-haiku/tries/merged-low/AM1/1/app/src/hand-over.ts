import {
    setAnimationTaskCategoryHandler,
    type AnimationGroup,
    type AnimationManager,
    type AnimationTaskCategoryHandler,
} from "@babylonjs/lite";

// One hand-over in progress: `from` gives way to `to` over `durationMs`.
// Its share of `to` is computed in a category handler, which runs before the
// manager's tasks (and so before the groups are evaluated) on every update.
interface HandOver {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    started: boolean;
    elapsedMs: number;
}

const CATEGORY = "hand-over";

const activeByManager = new WeakMap<AnimationManager, HandOver[]>();
const handlerByManager = new WeakMap<AnimationManager, AnimationTaskCategoryHandler>();
const ourHandlers = new WeakSet<AnimationTaskCategoryHandler>();

function stepMs(manager: AnimationManager, deltaMs: number): number {
    // With fixedDeltaMs above 0 the manager ignores the delta it is given.
    const d = manager.fixedDeltaMs > 0 ? manager.fixedDeltaMs : deltaMs;
    return Number.isFinite(d) && d > 0 ? d : 0;
}

// Weighted blending is already on, so the property gets sum(value * weight).
// The two weights always add up to 1.
function applyShare(h: HandOver, toShare: number): void {
    h.from.weight = 1 - toShare;
    h.to.weight = toShare;
}

function advance(manager: AnimationManager, deltaMs: number): void {
    const list = activeByManager.get(manager);
    if (!list || list.length === 0) {
        return;
    }
    const step = stepMs(manager, deltaMs);
    for (const h of [...list]) {
        if (!h.started) {
            // The first update after the call shows `from` alone.
            h.started = true;
            applyShare(h, 0);
            continue;
        }
        h.elapsedMs += step;
        const share = h.durationMs <= 0 ? 1 : Math.min(1, h.elapsedMs / h.durationMs);
        applyShare(h, share);
        if (share >= 1) {
            // Finished: `to` alone, and the weights stay as they are.
            list.splice(list.indexOf(h), 1);
        }
    }
}

function ensureHandler(manager: AnimationManager): void {
    const current = manager._taskCategoryHandler;
    if (current !== undefined && handlerByManager.get(manager) === current) {
        return;
    }
    // The manager has a single category handler. If another one is installed,
    // keep it by calling it from ours, under its own category.
    const prev = current !== undefined && !ourHandlers.has(current) ? current : undefined;
    const category = prev && manager._taskCategory ? manager._taskCategory : CATEGORY;
    const handler: AnimationTaskCategoryHandler = (m, deltaMs) => {
        advance(m, deltaMs);
        return prev ? prev(m, deltaMs) : false;
    };
    ourHandlers.add(handler);
    handlerByManager.set(manager, handler);
    setAnimationTaskCategoryHandler(manager, category, handler);
}

/**
 * Passes the object's animated properties from `from` to `to` over `durationMs`.
 * The next update shows `from` alone, the share of `to` then grows linearly
 * with time, and after `durationMs` it shows `to` alone.
 * Calling it again replaces any hand-over that involves `from` or `to`.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (from === to) {
        throw new RangeError("handOver: from and to must be different groups");
    }
    if (Number.isNaN(durationMs)) {
        throw new RangeError("handOver: durationMs must be a number");
    }

    let list = activeByManager.get(manager);
    if (!list) {
        list = [];
        activeByManager.set(manager, list);
    }

    // Drop hand-overs that touch either group. Groups they leave behind get
    // weight 0, so they do not add to the property.
    for (let i = list.length - 1; i >= 0; i--) {
        const old = list[i];
        if (old.from === from || old.from === to || old.to === from || old.to === to) {
            list.splice(i, 1);
            for (const g of [old.from, old.to]) {
                if (g !== from && g !== to) {
                    g.weight = 0;
                }
            }
        }
    }

    const h: HandOver = {
        from,
        to,
        durationMs: Math.max(0, durationMs),
        started: false,
        elapsedMs: 0,
    };
    list.push(h);
    applyShare(h, 0);
    ensureHandler(manager);
}
