import { addAnimationTask, createAnimationTask, fadeAnimationWeight, removeAnimationTask } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface ActiveHandOver {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly stop: () => void;
}

// The hand-over that each group currently belongs to.
const activeHandOvers = new WeakMap<AnimationGroup, ActiveHandOver>();

/**
 * Passes the object from `from` to `to` over `durationMs`.
 *
 * The first frame after the call shows `from` alone, whatever its length. From that frame on, the share
 * of `to` grows linearly with time, and `to` shows alone once `durationMs` has passed.
 * Both groups keep playing and stay on the manager. Property blending must already be on for the manager.
 *
 * Calling again stops a hand-over still running on either group. If the new call reverses a hand-over
 * that is part way through, the object jumps to the new `from` on the next frame.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`handOver needs a positive durationMs, got ${durationMs}`);
    }
    if (from === to) {
        throw new Error("handOver needs two different groups");
    }

    // Stop any hand-over still running on either group. Groups it was moving that are not part of
    // this pair are held at 0, so they stop contributing.
    const displaced = new Set<AnimationGroup>();
    for (const group of [from, to]) {
        const previous = activeHandOvers.get(group);
        if (previous !== undefined) {
            previous.stop();
            activeHandOvers.delete(previous.from);
            activeHandOvers.delete(previous.to);
            displaced.add(previous.from);
            displaced.add(previous.to);
        }
    }
    displaced.delete(from);
    displaced.delete(to);
    for (const group of displaced) {
        holdWeight(manager, group, 0, durationMs);
    }

    // Starting weights, set now so that the next frame shows `from` alone.
    holdWeight(manager, from, 1, durationMs);
    holdWeight(manager, to, 0, durationMs);

    // Fades step before the groups are evaluated, so fades started here would already move the weights
    // on the next frame. A one-shot task starts them after that frame has been evaluated instead.
    let pending = true;
    const trigger: AnimationTask = createAnimationTask(() => {
        if (!pending) {
            return;
        }
        pending = false;
        removeAnimationTask(manager, trigger);
        fadeAnimationWeight(manager, from, { from: 1, to: 0, durationMs });
        fadeAnimationWeight(manager, to, { from: 0, to: 1, durationMs });
    });

    const record: ActiveHandOver = {
        from,
        to,
        stop: () => {
            if (!pending) {
                return;
            }
            pending = false;
            if (trigger.active) {
                removeAnimationTask(manager, trigger);
            }
        },
    };
    activeHandOvers.set(from, record);
    activeHandOvers.set(to, record);
    addAnimationTask(manager, trigger);
}

// A fade between equal values leaves the weight where it is. It still replaces any fade running on the group.
function holdWeight(manager: AnimationManager, group: AnimationGroup, weight: number, durationMs: number): void {
    fadeAnimationWeight(manager, group, { from: weight, to: weight, durationMs });
}
