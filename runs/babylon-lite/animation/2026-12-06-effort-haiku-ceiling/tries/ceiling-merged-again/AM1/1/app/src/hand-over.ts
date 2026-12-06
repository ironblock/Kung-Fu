import {
    addAnimationTask,
    createAnimationTask,
    fadeAnimationWeight,
    removeAnimationTask,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

/**
 * Shortest fade handed to fadeAnimationWeight. A durationMs of 0 is stretched to this,
 * so the frame after the first one shows `to` alone, and no fade ever divides by 0.
 */
const MIN_FADE_MS = 1e-6;

/** A hand-over whose fades start during the manager's next update. */
interface PendingStart {
    readonly manager: AnimationManager;
    readonly groups: readonly [AnimationGroup, AnimationGroup];
    readonly task: AnimationTask;
}

/** The not-yet-started hand-over each group is part of, so a newer call can cancel it. */
const pendingStarts = new WeakMap<AnimationGroup, PendingStart>();

function release(start: PendingStart): void {
    for (const group of start.groups) {
        if (pendingStarts.get(group) === start) {
            pendingStarts.delete(group);
        }
    }
}

function cancelPendingStart(group: AnimationGroup): void {
    const start = pendingStarts.get(group);
    if (start !== undefined) {
        release(start);
        removeAnimationTask(start.manager, start.task);
    }
}

/**
 * Sets the group's weight at once and keeps it there. Because a new fade on a group
 * replaces the old one, this also cancels any fade still running on it.
 */
function holdWeight(manager: AnimationManager, group: AnimationGroup, weight: number): void {
    fadeAnimationWeight(manager, group, { from: weight, to: weight, durationMs: MIN_FADE_MS });
}

/**
 * Passes the object animated by `from` over to `to`.
 *
 * The next update of `manager` shows `from` alone. From then on the weight of `to` grows
 * linearly with the manager's time, with `from` at 1 minus that, until `durationMs` later
 * `to` is alone and stays so. Neither group is played, paused, stopped or removed.
 * Calling it again, for example the other way round, replaces a hand-over in progress.
 *
 * Timing: fadeAnimationWeight steps weights before the groups are evaluated, so a fade
 * started now would already have moved on the next frame. Instead both weights are held
 * now, and a one-shot task, which first runs during the next update, starts the fades;
 * their first step is then the update after that one.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (from === to) {
        throw new Error("handOver: from and to must be different animation groups");
    }
    if (!Number.isFinite(durationMs) || durationMs < 0) {
        throw new RangeError(`handOver: durationMs must be a finite number >= 0, got ${durationMs}`);
    }

    // A hand-over between these groups that has not started yet must not start later.
    cancelPendingStart(from);
    cancelPendingStart(to);

    // From the next frame on: `from` alone. This also cancels fades from an earlier call.
    holdWeight(manager, from, 1);
    holdWeight(manager, to, 0);

    const fadeMs = Math.max(durationMs, MIN_FADE_MS);
    const start: PendingStart = {
        manager,
        groups: [from, to],
        task: createAnimationTask(
            (m, _deltaMs, task) => {
                removeAnimationTask(m, task);
                // Both "from" values equal the held weights, so this frame is unchanged.
                fadeAnimationWeight(m, from, { from: 1, to: 0, durationMs: fadeMs });
                fadeAnimationWeight(m, to, { from: 0, to: 1, durationMs: fadeMs });
            },
            // Also runs if the task is removed by clearAnimationManager.
            { dispose: () => release(start) },
        ),
    };
    pendingStarts.set(from, start);
    pendingStarts.set(to, start);
    addAnimationTask(manager, start.task);
}
