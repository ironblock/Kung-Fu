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
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly task: AnimationTask;
}

// Hand-overs still running, per manager. Used so that a new hand-over touching
// the same groups (e.g. the reverse call) replaces the running one.
const runningHandOvers = new WeakMap<AnimationManager, HandOverRecord[]>();

function forget(manager: AnimationManager, record: HandOverRecord): void {
    const list = runningHandOvers.get(manager);
    if (list !== undefined) {
        const index = list.indexOf(record);
        if (index >= 0) {
            list.splice(index, 1);
        }
    }
}

/**
 * Passes the object animated by `from` over to `to` during `durationMs`.
 *
 * - On the next frame, `from` alone is shown (weights 1 / 0), however short that frame is.
 * - `to`'s share then grows linearly with elapsed time, reaching 1 after `durationMs`.
 * - The shares always sum to 1 (they are set as `1 - share` and `share`).
 * - Both groups keep playing and stay on `manager`.
 * - Calling again, including the reverse direction mid-hand-over, replaces the
 *   running hand-over for those groups.
 *
 * Requires weighted blending to be enabled on `manager` already.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`handOver: durationMs must be a positive finite number, got ${durationMs}`);
    }
    if (from === to) {
        throw new Error("handOver: 'from' and 'to' must be different groups");
    }

    // `to` may have just been created and not yet be on the manager.
    const toOwner = getAnimationGroupOwner(to);
    if (toOwner === undefined) {
        addAnimationGroup(manager, to);
    } else if (toOwner !== manager) {
        throw new Error("handOver: 'to' belongs to a different AnimationManager");
    }
    if (getAnimationGroupOwner(from) !== manager) {
        throw new Error("handOver: 'from' is not on this AnimationManager");
    }

    // Replace any running hand-over that involves either group.
    let list = runningHandOvers.get(manager);
    if (list === undefined) {
        list = [];
        runningHandOvers.set(manager, list);
    }
    for (const old of list.slice()) {
        if (old.from === from || old.from === to || old.to === from || old.to === to) {
            old.task.active = false;
            removeAnimationTask(manager, old.task);
            forget(manager, old);
        }
    }

    // Both groups play. Leave a group that is already playing untouched.
    if (!from.isPlaying) {
        playAnimation(from);
    }
    if (!to.isPlaying) {
        playAnimation(to);
    }

    // Starting state: `from` alone. The first tick after this call keeps it there.
    setAnimationWeight(from, 1);
    setAnimationWeight(to, 0);

    let started = false;
    let elapsedMs = 0;
    let record: HandOverRecord | undefined;

    const task = createAnimationTask((_manager, deltaMs, self) => {
        if (!started) {
            // First frame after the call: `from` alone, whatever its length.
            started = true;
            return;
        }
        elapsedMs += deltaMs;

        if (elapsedMs >= durationMs) {
            setAnimationWeight(from, 0);
            setAnimationWeight(to, 1);
            self.active = false;
            removeAnimationTask(manager, self);
            if (record !== undefined) {
                forget(manager, record);
            }
            return;
        }

        const share = elapsedMs / durationMs;
        setAnimationWeight(to, share);
        setAnimationWeight(from, 1 - share);
    });

    record = { from, to, task };
    list.push(record);
    addAnimationTask(manager, task);
}
