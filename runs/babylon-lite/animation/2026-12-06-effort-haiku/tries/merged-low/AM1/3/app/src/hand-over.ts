import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

interface Handover {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    elapsedMs: number;
    started: boolean;
}

type PreUpdateHook = (manager: AnimationManager, deltaMs: number) => void;

const handoversByManager = new WeakMap<AnimationManager, Handover[]>();
const hookByManager = new WeakMap<AnimationManager, PreUpdateHook>();

function removeHandover(manager: AnimationManager, handover: Handover): void {
    const list = handoversByManager.get(manager);
    if (list) {
        const index = list.indexOf(handover);
        if (index >= 0) list.splice(index, 1);
    }
}

function applyShares(handover: Handover, toShare: number): void {
    // Shares always sum to 1: from gets 1 - toShare, to gets toShare.
    // Both groups keep playing; only their weights change.
    handover.from.weight = 1 - toShare;
    handover.to.weight = toShare;
}

// Runs before the manager's tasks on every update, so the weights are in
// place before the groups are evaluated.
function stepHandovers(manager: AnimationManager, deltaMs: number): void {
    // With fixedDeltaMs above 0 the library ignores deltaMs, so do the same.
    // Otherwise a negative or non-finite delta makes the update do nothing.
    const dt = manager.fixedDeltaMs > 0 ? manager.fixedDeltaMs : deltaMs;
    if (!Number.isFinite(dt) || dt < 0) return;

    const list = handoversByManager.get(manager);
    if (!list) return;

    for (const handover of [...list]) {
        handover.elapsedMs += dt;
        const done = handover.elapsedMs >= handover.durationMs;
        // The first frame after the call shows `from` alone, however short it is.
        const share = done ? 1 : handover.started ? handover.elapsedMs / handover.durationMs : 0;
        handover.started = true;
        applyShares(handover, share);
        if (done) removeHandover(manager, handover);
    }
}

function ensureHook(manager: AnimationManager): void {
    const current = manager._preUpdate;
    if (current !== undefined && current === hookByManager.get(manager)) return;

    const previous = current;
    const hook: PreUpdateHook = (m, deltaMs) => {
        previous?.(m, deltaMs);
        stepHandovers(m, deltaMs);
    };
    hookByManager.set(manager, hook);
    manager._preUpdate = hook;
}

/**
 * Hands the animated object over from `from` to `to`, both playing on `manager`
 * with weighted blending enabled. Starts with `from` alone; `to`'s share grows
 * linearly to 1 over `durationMs`, then `to` stays alone. Calling again cancels
 * any handover still running on either group.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (from === to) throw new Error("handOver: from and to must be different groups");
    if (!Number.isFinite(durationMs) || durationMs < 0) {
        throw new Error("handOver: durationMs must be a finite number >= 0");
    }

    let list = handoversByManager.get(manager);
    if (!list) {
        list = [];
        handoversByManager.set(manager, list);
    }

    // Cancel running handovers that involve either group; the new one takes over their weights.
    for (const old of [...list]) {
        if (old.from === from || old.from === to || old.to === from || old.to === to) {
            removeHandover(manager, old);
        }
    }

    if (durationMs === 0) {
        from.weight = 0;
        to.weight = 1;
        return;
    }

    const handover: Handover = { from, to, durationMs, elapsedMs: 0, started: false };
    // Set now, not on the next update, so `to` (which starts at weight 1) never
    // adds its full value in between.
    applyShares(handover, 0);
    list.push(handover);
    ensureHook(manager);
}
