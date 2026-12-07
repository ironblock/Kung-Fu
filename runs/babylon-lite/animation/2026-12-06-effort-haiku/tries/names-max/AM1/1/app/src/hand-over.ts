import {
    addAnimationGroup,
    addAnimationTask,
    createAnimationTask,
    getAnimationGroupOwner,
    playAnimation,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

/** A hand-over that has not finished yet. */
interface PendingHandOver {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    /** False until the first frame after the call, which shows `from` alone. */
    started: boolean;
    /** Milliseconds elapsed since that first frame. */
    elapsedMs: number;
}

interface HandOverDriver {
    /** Task on the manager that advances the pending hand-overs each frame. */
    readonly task: AnimationTask;
    readonly pending: PendingHandOver[];
}

const drivers = new WeakMap<AnimationManager, HandOverDriver>();

/**
 * Hands the object over from `from` to `to` over `durationMs` milliseconds.
 *
 * - The first frame after the call shows `from` alone, however short that frame is.
 * - From that frame on, the share of `to` grows linearly with time, measured from
 *   that frame, until after `durationMs` `to` is shown alone and stays so.
 * - Neither group is stopped or removed from `manager`.
 * - A call supersedes any hand-over still running on `from` or `to`. Its first
 *   frame shows `from` alone as well, so reversing mid-way can jump.
 *
 * `from` should be the group that is showing the object when the call is made.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (from === to) {
        throw new RangeError("handOver: from and to must be different groups.");
    }
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
        throw new RangeError(`handOver: durationMs must be a positive, finite number (got ${durationMs}).`);
    }

    // `to` may have just been created, so it may not be on the manager or playing yet.
    attachToManager(manager, from);
    attachToManager(manager, to);
    if (!to.isPlaying) {
        playAnimation(to);
    }

    const driver = getDriver(manager);

    // Supersede any hand-over still running on either group. Zero its two groups here;
    // `from` and `to` are set just below.
    for (let i = driver.pending.length - 1; i >= 0; i--) {
        const p = driver.pending[i];
        if (p.from === from || p.to === from || p.from === to || p.to === to) {
            setAnimationWeight(p.from, 0);
            setAnimationWeight(p.to, 0);
            driver.pending.splice(i, 1);
        }
    }

    // Set the weights now rather than on the next update, so the next frame shows
    // `from` alone even if the manager mixes before this hand-over's task runs.
    setAnimationWeight(from, 1);
    setAnimationWeight(to, 0);
    driver.pending.push({ from, to, durationMs, started: false, elapsedMs: 0 });
}

function attachToManager(manager: AnimationManager, group: AnimationGroup): void {
    const owner = getAnimationGroupOwner(group);
    if (owner === manager) {
        return;
    }
    if (owner !== undefined) {
        throw new Error(`handOver: group "${group.name}" belongs to a different AnimationManager.`);
    }
    addAnimationGroup(manager, group);
}

function getDriver(manager: AnimationManager): HandOverDriver {
    let driver = drivers.get(manager);
    if (driver === undefined) {
        driver = createDriver();
        drivers.set(manager, driver);
    }
    // Re-add the task if the manager's task list has been cleared since.
    if (!manager.animations.includes(driver.task)) {
        addAnimationTask(manager, driver.task);
    }
    return driver;
}

function createDriver(): HandOverDriver {
    const pending: PendingHandOver[] = [];
    const task = createAnimationTask((_manager, deltaMs) => advance(pending, deltaMs));
    task.active = true;
    return { task, pending };
}

function advance(pending: PendingHandOver[], deltaMs: number): void {
    const dt = deltaMs > 0 ? deltaMs : 0; // ignores NaN and negative steps
    for (let i = pending.length - 1; i >= 0; i--) {
        const p = pending[i];
        if (p.started) {
            p.elapsedMs += dt;
        }
        p.started = true;
        const share = Math.min(1, p.elapsedMs / p.durationMs);
        setAnimationWeight(p.from, 1 - share);
        setAnimationWeight(p.to, share);
        if (share === 1) {
            pending.splice(i, 1);
        }
    }
}
