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

interface HandOverRecord {
    readonly manager: AnimationManager;
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly task: AnimationTask;
}

// Hand-overs currently in progress. A group takes part in at most one.
const records = new Set<HandOverRecord>();

function cancelInvolving(group: AnimationGroup): void {
    for (const record of records) {
        if (record.from === group || record.to === group) {
            record.task.active = false;
            removeAnimationTask(record.manager, record.task);
            records.delete(record);
        }
    }
}

/**
 * Passes the object's animation from `from` to `to` over `durationMs`.
 *
 * The first frame after the call shows `from` alone. Afterwards the share of
 * `to` grows linearly with time until it reaches 1, after which `to` alone is
 * shown. Both groups keep playing and stay on `manager`. Calling again (even
 * in reverse, or mid-hand-over) replaces the previous hand-over involving
 * either group.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    cancelInvolving(from);
    cancelInvolving(to);

    for (const group of [from, to]) {
        if (getAnimationGroupOwner(group) !== manager) {
            addAnimationGroup(manager, group);
        }
        if (!group.isPlaying) {
            playAnimation(group);
        }
    }

    const duration = Math.max(0, durationMs);
    let started = false;
    let elapsedMs = 0;

    // Weights are set directly, so the pair always sums to 1 and no other
    // group's weight is touched.
    const apply = (share: number): void => {
        setAnimationWeight(from, 1 - share);
        setAnimationWeight(to, share);
    };

    const record: HandOverRecord = {
        manager,
        from,
        to,
        task: createAnimationTask((_m, deltaMs) => {
            if (!started) {
                // First frame: `from` alone, however short the hand-over is.
                started = true;
                apply(0);
                return;
            }
            elapsedMs += deltaMs;
            const share = duration > 0 ? Math.min(1, elapsedMs / duration) : 1;
            apply(share);
            if (share >= 1) {
                // Done: `to` alone from now on. Deactivate rather than remove
                // so the manager's task list is not mutated mid-update.
                record.task.active = false;
                records.delete(record);
            }
        }),
    };
    records.add(record);

    apply(0);
    addAnimationTask(manager, record.task);
}
