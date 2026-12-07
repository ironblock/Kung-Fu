import {
    addAnimationGroup,
    addAnimationTask,
    createAnimationTask,
    getAnimationGroupOwner,
    playAnimation,
    removeAnimationTask,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface ActiveHandOver {
    cancel(): void;
}

// Latest hand-over that involves a given group. Both groups of a hand-over drive
// the same object, so a new hand-over that touches either one supersedes the old one.
const activeByGroup = new WeakMap<AnimationGroup, ActiveHandOver>();

// Tasks created by this module, so that finished ones can be removed from the manager.
const ownedTasks = new WeakSet<AnimationTask>();

function removeInactiveOwnedTasks(manager: AnimationManager): void {
    // Iterate over a copy: removal must not disturb the manager's own iteration.
    for (const task of [...manager.animations]) {
        if (ownedTasks.has(task) && !task.active) {
            removeAnimationTask(manager, task);
        }
    }
}

/**
 * Passes the object animated by `from` over to `to`.
 *
 * - The first frame stepped after this call shows `from` alone (the clock starts at that frame,
 *   so its delta is not counted).
 * - The share of `to` then grows linearly with elapsed time and reaches 1 after `durationMs`,
 *   at which point `to` is shown alone. Shares always sum to 1.
 * - Both groups are kept on `manager` and playing. Weights are also set immediately in this call.
 * - Calling again (including the reverse direction, or while a hand-over is in progress)
 *   cancels the previous hand-over on these groups and starts a new one from `from` alone.
 *
 * Expects weighted blending to already be enabled on `manager`.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (from === to) {
        throw new RangeError("handOver: 'from' and 'to' must be different animation groups");
    }
    if (!(durationMs > 0) || !Number.isFinite(durationMs)) {
        throw new RangeError("handOver: durationMs must be a positive finite number");
    }

    // Supersede any hand-over still running on either group.
    activeByGroup.get(from)?.cancel();
    activeByGroup.get(to)?.cancel();
    removeInactiveOwnedTasks(manager);

    for (const group of [from, to]) {
        if (getAnimationGroupOwner(group) !== manager) {
            addAnimationGroup(manager, group);
        }
        if (!group.isPlaying) {
            playAnimation(group);
        }
    }

    const setShares = (toShare: number): void => {
        setAnimationWeight(from, 1 - toShare);
        setAnimationWeight(to, toShare);
    };

    // Show `from` alone right away; the first stepped frame does the same.
    setShares(0);

    let elapsedMs = 0;
    let started = false;
    let finished = false;

    const finish = (): void => {
        finished = true;
        task.active = false;
        setShares(1);
    };

    const task: AnimationTask = createAnimationTask((_manager, deltaMs) => {
        if (finished) {
            return;
        }
        if (!started) {
            started = true;
            setShares(0);
            return;
        }
        elapsedMs += deltaMs;
        if (elapsedMs >= durationMs) {
            finish();
            return;
        }
        setShares(elapsedMs / durationMs);
    });
    ownedTasks.add(task);

    const handOverState: ActiveHandOver = {
        cancel(): void {
            finished = true;
            task.active = false;
        },
    };
    activeByGroup.set(from, handOverState);
    activeByGroup.set(to, handOverState);

    addAnimationTask(manager, task);
}
