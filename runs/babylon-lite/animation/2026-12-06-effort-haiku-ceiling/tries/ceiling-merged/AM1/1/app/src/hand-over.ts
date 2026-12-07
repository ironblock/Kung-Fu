import {
    addAnimationTask,
    createAnimationTask,
    fadeAnimationWeight,
    getAnimationGroups,
    removeAnimationTask,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

/**
 * The groups that have been handed over between on one object. A later hand-over
 * silences those of them it does not involve, and cancels a start still pending.
 */
interface Family {
    readonly manager: AnimationManager;
    readonly members: Set<AnimationGroup>;
    /** The task that starts the fades on the next update, until it has run. */
    start: AnimationTask | undefined;
}

const families = new WeakMap<AnimationGroup, Family>();

/** Length of a fade from a weight to the same weight. Any positive length will do. */
const HOLD_MS = 1;

/**
 * Hands the object animated by `from` over to `to`, which animates the same properties.
 *
 * The next update of `manager` shows `from` alone, whatever its delta. From then on the
 * weight of `to` rises linearly with the manager's time, the weight of `from` is the rest,
 * and `durationMs` later `to` is alone and stays so. Both groups keep playing on `manager`.
 * A new call involving either group replaces this one, starting again from its own `from`.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
        throw new RangeError(`handOver: durationMs must be a finite number >= 0, got ${durationMs}`);
    }

    const family = joinFamily(manager, from, to);

    // Weights are set through a fade from the weight to itself: that applies at once and
    // replaces any fade still running on the group, which would otherwise move it again
    // before the next update evaluates the groups. Plain assignment would not stop it.
    // A group created just now is at weight 1, so `to` must be brought down to 0 here.
    for (const group of family.members) {
        if (group !== from && group !== to) hold(manager, group, 0);
    }
    hold(manager, to, 0);
    hold(manager, from, 1);
    if (from === to) return;

    // Fades move by each update's delta before the groups are evaluated, so fades started
    // now would already show some of `to` on the next update (all of it after a long frame).
    // They are started instead from a task during the next update, which first moves them
    // on the update after; the hand-over's time is counted from the next update on.
    const start = createAnimationTask(
        (_manager, _deltaMs, task) => {
            if (family.start !== task) return;
            removeAnimationTask(manager, task);
            family.start = undefined;
            if (durationMs === 0) {
                hold(manager, from, 0);
                hold(manager, to, 1);
            } else {
                // Same manager, same start, same length: both move by the same steps, so the
                // two weights stay w and 1 - w.
                fadeAnimationWeight(manager, from, { from: 1, to: 0, durationMs });
                fadeAnimationWeight(manager, to, { from: 0, to: 1, durationMs });
            }
        },
        {
            // Also runs when the task is removed by clearAnimationManager.
            dispose: () => {
                if (family.start === start) family.start = undefined;
            },
        },
    );
    family.start = start;
    addAnimationTask(manager, start);
}

function hold(manager: AnimationManager, group: AnimationGroup, weight: number): void {
    fadeAnimationWeight(manager, group, { from: weight, to: weight, durationMs: HOLD_MS });
}

/**
 * Merges the families of `from` and `to` into one, keeping only groups still on `manager`,
 * and cancels their pending starts.
 */
function joinFamily(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup): Family {
    const live = getAnimationGroups(manager);
    const members = new Set<AnimationGroup>([from, to]);
    for (const group of [from, to]) {
        const old = families.get(group);
        if (old === undefined) continue;
        if (old.start !== undefined) {
            removeAnimationTask(old.manager, old.start);
            old.start = undefined;
        }
        for (const member of old.members) {
            if (live.includes(member)) members.add(member);
            else families.delete(member);
        }
    }
    const family: Family = { manager, members, start: undefined };
    for (const member of members) families.set(member, family);
    return family;
}
