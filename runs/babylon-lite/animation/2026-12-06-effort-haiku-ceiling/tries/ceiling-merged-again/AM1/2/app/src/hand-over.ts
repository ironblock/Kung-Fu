import { addAnimationTask, createAnimationTask, fadeAnimationWeight, removeAnimationTask } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

/** A hand-over whose fades have not started yet. They start in the first update after the call. */
interface PendingHandOver {
    readonly manager: AnimationManager;
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    readonly task: AnimationTask;
}

/** Pending hand-overs, under both of their groups. */
const pendingByGroup = new WeakMap<AnimationGroup, PendingHandOver>();

/** Length of a fade that only holds a weight (from w to the same w). Any positive length works. */
const HOLD_MS = 1;

/**
 * Hands the object over from `from` to `to` over `durationMs` of manager time.
 *
 * The next frame shows `from` alone, whatever its delta. After that, `to`'s weight grows linearly
 * with the time the manager is stepped by, and `from` gets the rest. After `durationMs` the weights
 * stay at 0 and 1, so `to` is shown alone. They are not reset to 1 afterwards, because when every
 * weight is 1 the blend is skipped and the group added last wins. Both groups keep playing on the
 * manager. A later call that involves either group, in either direction, replaces this one, and
 * its next frame shows its own `from` alone.
 *
 * This expects weighted blending to be switched on for `manager` already. It doesn't switch it on
 * itself, because the two kinds of blending share one slot and switching one on turns the other off.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    if (from === to) {
        throw new RangeError("handOver: from and to must be different groups");
    }
    if (!(durationMs >= 0)) {
        throw new RangeError(`handOver: durationMs must be 0 or more, got ${durationMs}`);
    }

    cancelPending(from);
    cancelPending(to);

    // Show `from` alone until the fades start. A new fade on a group replaces the fade it already
    // has, so this also stops an earlier hand-over that is still running between these groups. The
    // fade's start weight is applied immediately, which brings a `to` that was just created (at
    // weight 1) down to 0 before the next update.
    hold(manager, from, 1);
    hold(manager, to, 0);

    // The real fades can't start here. fadeAnimationWeight steps its fades at the start of every
    // update, before the groups are blended, so the next frame would already be one delta in. A task
    // added now first runs in the next update, and tasks run after that update's blend (blending is
    // the manager's category handler, which runs before the tasks). Fades started from that task
    // leave that frame at `from` alone and first move on the frame after, by that frame's delta.
    const task = createAnimationTask(() => start(pending), { dispose: () => forget(pending) });
    const pending: PendingHandOver = { manager, from, to, durationMs, task };
    pendingByGroup.set(from, pending);
    pendingByGroup.set(to, pending);
    addAnimationTask(manager, task);
}

function start(pending: PendingHandOver): void {
    const { manager, from, to, durationMs, task } = pending;
    forget(pending);
    removeAnimationTask(manager, task);
    if (durationMs > 0) {
        fadeAnimationWeight(manager, from, { from: 1, to: 0, durationMs });
        fadeAnimationWeight(manager, to, { from: 0, to: 1, durationMs });
    } else {
        // Nothing to fade. This frame has already been blended with `from` alone, so `to` takes
        // over from the next frame on.
        hold(manager, from, 0);
        hold(manager, to, 1);
    }
}

function cancelPending(group: AnimationGroup): void {
    const pending = pendingByGroup.get(group);
    if (pending) {
        forget(pending);
        removeAnimationTask(pending.manager, pending.task);
    }
}

function forget(pending: PendingHandOver): void {
    if (pendingByGroup.get(pending.from) === pending) pendingByGroup.delete(pending.from);
    if (pendingByGroup.get(pending.to) === pending) pendingByGroup.delete(pending.to);
}

function hold(manager: AnimationManager, group: AnimationGroup, weight: number): void {
    fadeAnimationWeight(manager, group, { from: weight, to: weight, durationMs: HOLD_MS });
}
