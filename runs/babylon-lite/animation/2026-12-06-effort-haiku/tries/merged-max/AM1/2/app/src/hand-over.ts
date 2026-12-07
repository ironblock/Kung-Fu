import {
    addAnimationTask,
    createAnimationTask,
    fadeAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
    type AnimationTask,
} from "@babylonjs/lite";

// Length of the fades that pin a weight (a fade to the value the weight already has changes nothing
// while it runs, and it replaces any fade on that group). It is also the blend length for durationMs 0.
const PIN_MS = 1;

interface PendingHandOver {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
}

class HandOverState {
    // Each group's partner in the latest hand-over that involved it.
    readonly partners = new Map<AnimationGroup, AnimationGroup>();
    // The latest hand-over whose blend has not started yet. A newer call replaces it.
    pending: PendingHandOver | undefined = undefined;
    readonly task: AnimationTask;

    constructor(manager: AnimationManager) {
        // Starts the pending blend. Its fades first step on the next update, so the first update after
        // the call still shows `from` alone.
        this.task = createAnimationTask(() => {
            const next = this.pending;
            this.pending = undefined;
            if (next !== undefined) {
                startBlend(manager, next);
            }
        });
    }
}

const states = new WeakMap<AnimationManager, HandOverState>();

/**
 * Hands the object over from `from` to `to`. Both groups must be on `manager`.
 *
 * The first update after the call shows `from` alone. From that update, `to` fades in linearly over
 * `durationMs` while `from` fades out, so the two shares always sum to 1. After `durationMs`, `to`
 * shows alone. Both groups keep playing and stay on the manager.
 *
 * Calling again while a blend is running starts from the new `from` alone on the next update. A clip
 * that was paired with the new `from` or `to` in an earlier call is set to 0.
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
    if (from._animationManager !== manager || to._animationManager !== manager) {
        throw new Error("handOver: both groups must be on the given manager");
    }
    if (!Number.isFinite(durationMs) || durationMs < 0) {
        throw new RangeError(`handOver: durationMs must be a finite number >= 0, got ${durationMs}`);
    }

    const state = getState(manager);
    for (const group of [from, to]) {
        const old = state.partners.get(group);
        if (old !== undefined && old !== from && old !== to) {
            pin(manager, old, 0);
            state.partners.delete(old);
        }
    }
    state.partners.set(from, to);
    state.partners.set(to, from);

    // `from` alone on the next update. The pins also replace any fade still running on either group.
    pin(manager, from, 1);
    pin(manager, to, 0);
    state.pending = { from, to, durationMs };
}

function getState(manager: AnimationManager): HandOverState {
    let state = states.get(manager);
    if (state === undefined) {
        state = new HandOverState(manager);
        states.set(manager, state);
    }
    // Put the task back if something cleared the manager's tasks since the last call.
    if (!manager.animations.includes(state.task)) {
        addAnimationTask(manager, state.task);
    }
    return state;
}

function startBlend(manager: AnimationManager, { from, to, durationMs }: PendingHandOver): void {
    const blendMs = durationMs > 0 ? durationMs : PIN_MS;
    // Both fades start from the weights the pins already set, so this changes nothing in the update it runs in.
    fadeAnimationWeight(manager, from, { to: 0, from: 1, durationMs: blendMs });
    fadeAnimationWeight(manager, to, { to: 1, from: 0, durationMs: blendMs });
}

function pin(manager: AnimationManager, group: AnimationGroup, weight: number): void {
    fadeAnimationWeight(manager, group, { to: weight, from: weight, durationMs: PIN_MS });
}
