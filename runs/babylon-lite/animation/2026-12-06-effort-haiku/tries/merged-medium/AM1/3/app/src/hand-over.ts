import {
    addAnimationTask,
    createAnimationTask,
    fadeAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface PendingHandOver {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
}

interface HandOverState {
    readonly task: AnimationTask;
    pending: PendingHandOver | null;
}

// One bookkeeping task per manager. It starts the weight fades on the first
// update after a handOver, so that the time origin of the blend is that update
// and its deltaMs is not counted: the frame right after handOver shows `from`
// alone, however short it is.
const states = new WeakMap<AnimationManager, HandOverState>();

function getState(manager: AnimationManager): HandOverState {
    let state = states.get(manager);
    if (!state) {
        const created: { task: AnimationTask; pending: PendingHandOver | null } = {
            task: createAnimationTask(() => {
                const current = created.pending;
                if (current === null) {
                    return;
                }
                created.pending = null;
                // Both fades use the same duration and are stepped by the same
                // deltas, so their weights always sum to 1.
                fadeAnimationWeight(manager, current.from, {
                    from: 1,
                    to: 0,
                    durationMs: current.durationMs,
                });
                fadeAnimationWeight(manager, current.to, {
                    from: 0,
                    to: 1,
                    durationMs: current.durationMs,
                });
            }),
            pending: null,
        };
        state = created;
        states.set(manager, state);
    }
    // clearAnimationManager removes tasks, so make sure ours is attached.
    if (!manager.animations.includes(state.task)) {
        addAnimationTask(manager, state.task);
    }
    return state;
}

/**
 * Hands the object animated by `from` over to `to`.
 *
 * - On the next frame, `from` has weight 1 and `to` has weight 0.
 * - Over `durationMs` (counted from the first frame after the call) the weight of
 *   `to` grows linearly to 1 and that of `from` falls linearly to 0, so the two
 *   always add up to 1. Afterwards `to` has weight 1 and `from` has weight 0.
 * - Both groups keep playing and stay attached to `manager`.
 * - Calling it again, in either direction, replaces the hand-over in progress.
 *
 * Requires property animation blending to be enabled on `manager`.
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
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError("handOver: durationMs must be a finite number greater than 0");
    }

    const state = getState(manager);

    // Take effect at once: `from` at 1, `to` at 0. The fades with equal start
    // and end values hold these weights and replace any fade still running on
    // either group, so nothing steps them before the first frame.
    fadeAnimationWeight(manager, from, { from: 1, to: 1, durationMs });
    fadeAnimationWeight(manager, to, { from: 0, to: 0, durationMs });

    // Starts on the next update, replacing these holds with the real fades.
    state.pending = { from, to, durationMs };
}
