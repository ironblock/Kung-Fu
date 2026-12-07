import {
    addAnimationGroup,
    addAnimationTask,
    createAnimationTask,
    getAnimationGroupOwner,
    getAnimationGroups,
    playAnimation,
    removeAnimationTask,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface HandOverRun {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    readonly task: AnimationTask;
    /** Time since the run's first frame; -1 until that frame has run. */
    elapsedMs: number;
    done: boolean;
}

const runsByManager = new WeakMap<AnimationManager, Set<HandOverRun>>();

/**
 * Passes the object from `from` to `to` over `durationMs`.
 *
 * The next frame shows `from` alone, whatever its length. From that frame on,
 * the share of `to` grows linearly with frame time, and `durationMs` after that
 * frame it shows `to` alone and stays so. Calling again replaces any hand-over
 * still running on either group, including one going the other way round.
 *
 * `from` should be the group the object is showing now. A group that an earlier
 * hand-over left at full weight, and that is not part of this one, is not turned off.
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
    if (!Number.isFinite(durationMs) || durationMs < 0) {
        throw new RangeError(`handOver: durationMs must be a finite number >= 0, got ${durationMs}`);
    }
    checkNotOnOtherManager(manager, from);
    checkNotOnOtherManager(manager, to);

    endRunsTouching(manager, from, to);
    attach(manager, from);
    attach(manager, to);

    let run!: HandOverRun;
    const task = createAnimationTask((_manager, deltaMs) => advance(run, deltaMs), {
        dispose: () => {
            run.done = true;
        },
    });
    run = { from, to, durationMs, task, elapsedMs: -1, done: false };

    // Set now rather than on the first update, so the next frame shows `from`
    // alone regardless of how the manager orders its work within a frame.
    setShares(run, 0);
    task.active = true;
    addAnimationTask(manager, task);
    runsFor(manager).add(run);
}

function checkNotOnOtherManager(manager: AnimationManager, group: AnimationGroup): void {
    const owner = getAnimationGroupOwner(group);
    if (owner !== undefined && owner !== manager) {
        throw new Error(`handOver: group "${group.name}" is on another AnimationManager`);
    }
}

/** Puts a group on the manager if it is not there yet, and starts it if it is stopped. */
function attach(manager: AnimationManager, group: AnimationGroup): void {
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }
    if (!group.isPlaying) {
        playAnimation(group);
    }
}

/** Ends running hand-overs that use `from` or `to`, and forgets finished ones. */
function endRunsTouching(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup): void {
    const runs = runsFor(manager);
    const isNew = (group: AnimationGroup): boolean => group === from || group === to;
    for (const run of Array.from(runs)) {
        if (!run.done && (isNew(run.from) || isNew(run.to))) {
            run.done = true;
            run.task.active = false;
            for (const group of [run.from, run.to]) {
                // A group that leaves the hand-over must stop contributing.
                if (!isNew(group)) {
                    setAnimationWeight(group, 0);
                }
            }
        }
        if (run.done) {
            runs.delete(run);
            if (manager.animations.includes(run.task)) {
                removeAnimationTask(manager, run.task);
            }
        }
    }
}

function runsFor(manager: AnimationManager): Set<HandOverRun> {
    let runs = runsByManager.get(manager);
    if (runs === undefined) {
        runs = new Set<HandOverRun>();
        runsByManager.set(manager, runs);
    }
    return runs;
}

/** Gives `to` the share `toShare` and `from` the rest, so the two always sum to 1. */
function setShares(run: HandOverRun, toShare: number): void {
    setAnimationWeight(run.from, 1 - toShare);
    setAnimationWeight(run.to, toShare);
}

/** Runs once per manager update while the hand-over is live. */
function advance(run: HandOverRun, deltaMs: number): void {
    if (run.done) {
        return;
    }
    if (run.elapsedMs < 0) {
        // First frame: `from` alone. The clock starts here, so this frame's length is not counted.
        run.elapsedMs = 0;
        setShares(run, 0);
        return;
    }
    run.elapsedMs += deltaMs > 0 ? deltaMs : 0;
    if (run.elapsedMs >= run.durationMs) {
        setShares(run, 1);
        run.done = true;
        run.task.active = false;
        return;
    }
    setShares(run, run.elapsedMs / run.durationMs);
}
