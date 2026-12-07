import {
    addAnimationGroup,
    addAnimationTask,
    createAnimationTask,
    getAnimationGroupOwner,
    playAnimation,
    removeAnimationTask,
    setAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
    type AnimationTask,
} from "@babylonjs/lite";

interface HandOverState {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    /** Share of `to` at the moment the hand-over started (0 for a fresh hand-over). */
    readonly startShare: number;
    /** Time elapsed since the hand-over started, as of the last frame. */
    elapsedMs: number;
    /** Share of `to` currently applied to the weights. The share of `from` is 1 - share. */
    share: number;
    task: AnimationTask | undefined;
    done: boolean;
}

// At most one hand-over is active per manager. Calling handOver again replaces it.
const activeStates = new WeakMap<AnimationManager, HandOverState>();

function applyShare(state: HandOverState, share: number): void {
    state.share = share;
    setAnimationWeight(state.from, 1 - share);
    setAnimationWeight(state.to, share);
}

function endState(manager: AnimationManager, state: HandOverState): void {
    state.done = true;
    if (activeStates.get(manager) === state) {
        activeStates.delete(manager);
    }
    if (state.task) {
        removeAnimationTask(manager, state.task);
        state.task = undefined;
    }
}

function createHandOverTask(state: HandOverState): AnimationTask {
    return createAnimationTask((manager, deltaMs) => {
        if (state.done) {
            return;
        }
        // The share is computed from the time elapsed before this frame, so the
        // first frame after handOver() shows `from` alone whatever its length.
        const progress = state.elapsedMs >= state.durationMs ? 1 : state.elapsedMs / state.durationMs;
        applyShare(state, state.startShare + (1 - state.startShare) * progress);
        state.elapsedMs += deltaMs;
        if (progress >= 1) {
            endState(manager, state);
        }
    });
}

/**
 * Passes the object animated by `from` over to `to`, on `manager`.
 * The share of `to` grows linearly from 0 to 1 over `durationMs`; the two shares always sum to 1.
 * Both groups keep playing and stay on the manager. Calling this with the groups swapped,
 * during a hand-over, continues from the current shares without a jump.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    let startShare = 0;
    const previous = activeStates.get(manager);
    if (previous) {
        if (previous.from === to && previous.to === from) {
            // Reversal: `to` (the old `from`) keeps the share it has right now.
            startShare = 1 - previous.share;
        }
        endState(manager, previous);
    }

    if (getAnimationGroupOwner(to) === undefined) {
        addAnimationGroup(manager, to);
    }
    if (!from.isPlaying) {
        playAnimation(from);
    }
    if (!to.isPlaying) {
        playAnimation(to);
    }

    if (!(durationMs > 0)) {
        // No time to blend: go straight to `to`.
        setAnimationWeight(from, 0);
        setAnimationWeight(to, 1);
        return;
    }

    const state: HandOverState = {
        from,
        to,
        durationMs,
        startShare,
        elapsedMs: 0,
        share: startShare,
        task: undefined,
        done: false,
    };
    // Apply the starting weights now, so `from` is alone even before the first frame runs.
    applyShare(state, startShare);

    const task = createHandOverTask(state);
    state.task = task;
    activeStates.set(manager, state);
    addAnimationTask(manager, task);
}
