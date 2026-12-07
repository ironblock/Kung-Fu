import {
    addAnimationTask,
    createAnimationTask,
    removeAnimationTask,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface Blend {
    readonly from: AnimationGroup;
    readonly to: AnimationGroup;
    readonly durationMs: number;
    /** Share of `to` when the blend starts. */
    readonly startShare: number;
    readonly task: AnimationTask;
    elapsedMs: number;
    started: boolean;
    finished: boolean;
}

// Blends still known to each manager, so that a later hand-over can replace them.
const blendsByManager = new WeakMap<AnimationManager, Blend[]>();

function setShare(blend: Blend, share: number): void {
    // The two shares always add up to 1.
    blend.to.weight = share;
    blend.from.weight = 1 - share;
}

/**
 * Passes the object animated by both groups from `from` to `to`.
 *
 * The first frame after the call shows `from` alone. After that, the share of
 * `to` grows linearly with the manager's time, reaching 1 (and `from` 0) after
 * `durationMs`. Both groups keep playing and stay attached to the manager.
 *
 * Calling again with the groups swapped replaces the blend in progress, starting
 * from the shares it has reached, so there is no jump.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
        throw new RangeError(`handOver: durationMs must be a finite number >= 0, got ${durationMs}`);
    }
    if (from === to) {
        throw new RangeError("handOver: from and to must be different groups");
    }

    // Retire finished blends, and any blend that uses one of these two groups.
    let blends = blendsByManager.get(manager);
    if (blends === undefined) {
        blends = [];
        blendsByManager.set(manager, blends);
    }
    const kept: Blend[] = [];
    for (const old of blends) {
        const touches =
            old.from === from || old.from === to || old.to === from || old.to === to;
        if (old.finished || touches) {
            removeAnimationTask(manager, old.task);
        } else {
            kept.push(old);
        }
    }

    // Where the object is now: `from`'s current weight is its share, so `to` takes the rest.
    const startShare = Math.min(1, Math.max(0, 1 - from.weight));

    if (durationMs === 0) {
        to.weight = 1;
        from.weight = 0;
        blends.splice(0, blends.length, ...kept);
        return;
    }

    let blend!: Blend;
    const task = createAnimationTask((_manager, deltaMs) => {
        if (!blend.started) {
            // The first frame shows the start share exactly, however short it is.
            blend.started = true;
        } else if (deltaMs > 0) {
            blend.elapsedMs += deltaMs;
        }
        const t = Math.min(blend.elapsedMs / blend.durationMs, 1);
        setShare(blend, t >= 1 ? 1 : startShare + (1 - startShare) * t);
        if (t >= 1) {
            blend.finished = true;
            blend.task.active = false; // stop touching the weights; the task stays in the list until pruned
        }
    });
    blend = { from, to, durationMs, startShare, task, elapsedMs: 0, started: false, finished: false };

    addAnimationTask(manager, task);
    // Run before the groups, so the weights set in this update apply to this update's pose.
    const list = manager.animations;
    const index = list.indexOf(task);
    if (index > 0) {
        list.splice(index, 1);
        list.unshift(task);
    }

    setShare(blend, startShare);
    kept.push(blend);
    blends.splice(0, blends.length, ...kept);
}
