import {
    addAnimationTask,
    createAnimationTask,
    playAnimation,
    removeAnimationTask,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface HandOverState {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    elapsedMs: number;
    started: boolean;
    task: AnimationTask;
}

// Hand-over tasks currently known to each manager (active or finished but not yet removed).
const handOvers = new WeakMap<AnimationManager, Set<HandOverState>>();

function applyShares(state: HandOverState, toShare: number): void {
    setAnimationWeight(state.from, 1 - toShare);
    setAnimationWeight(state.to, toShare);
}

function involves(state: HandOverState, from: AnimationGroup, to: AnimationGroup): boolean {
    return state.from === from || state.from === to || state.to === from || state.to === to;
}

/**
 * Passes the object animated by `from` over to `to` on `manager`.
 *
 * - On the first frame after the call, `from` alone is shown.
 * - The share of `to` then grows linearly and reaches 1 after `durationMs`; `to` alone is shown from then on.
 * - Both groups keep playing. Their weights always sum to 1.
 * - Calling again (in either direction, even mid-hand-over) replaces any earlier hand-over
 *   involving either group. The new `from` is shown alone on the next frame.
 *
 * Requires weighted blending to be enabled on `manager`. Weights are driven by a task added to
 * the manager, so this must run before the manager is stepped for the frame.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    let set = handOvers.get(manager);
    if (!set) {
        set = new Set<HandOverState>();
        handOvers.set(manager, set);
    }

    // Retire finished hand-overs and any hand-over that touches either group.
    for (const old of set) {
        if (!old.task.active || involves(old, from, to)) {
            old.task.active = false;
            removeAnimationTask(manager, old.task);
            set.delete(old);
        }
    }

    if (!from.isPlaying) playAnimation(from);
    if (!to.isPlaying) playAnimation(to);

    const state: HandOverState = {
        from,
        to,
        durationMs,
        elapsedMs: 0,
        started: false,
        task: undefined as unknown as AnimationTask,
    };

    state.task = createAnimationTask((_manager, deltaMs, task) => {
        if (!task.active) return;

        let toShare: number;
        if (!state.started) {
            // First frame: show `from` alone, and start the clock.
            state.started = true;
            toShare = 0;
        } else {
            state.elapsedMs += deltaMs;
            toShare = state.durationMs > 0 ? Math.min(1, state.elapsedMs / state.durationMs) : 1;
        }

        applyShares(state, toShare);

        if (toShare >= 1) {
            // Finished: `to` alone from now on. Leave the weights as they are.
            task.active = false;
            set.delete(state);
        }
    });
    state.task.active = true;

    applyShares(state, 0);
    set.add(state);
    addAnimationTask(manager, state.task);
}
