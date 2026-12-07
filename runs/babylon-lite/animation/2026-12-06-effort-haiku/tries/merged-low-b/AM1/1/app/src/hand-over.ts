import {
    addAnimationTask,
    createAnimationTask,
    playAnimation,
    removeAnimationTask,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

interface HandOverRecord {
    readonly task: AnimationTask;
    readonly groups: readonly AnimationGroup[];
}

// Each group that is part of a hand-over points at the record controlling it.
const records = new WeakMap<AnimationGroup, HandOverRecord>();

/**
 * Passes the object animated by `from` over to `to`, using weighted blending on `manager`.
 *
 * - The first frame after the call shows `from` alone; after `durationMs` of frames, `to` alone.
 * - In between, `to`'s weight is linear in elapsed frame time and `from`'s is 1 minus that,
 *   so the weights always sum to 1.
 * - Calling again (including the reverse direction) replaces the earlier hand-over on these groups.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    // Drop any hand-over that currently controls either group.
    for (const group of [from, to]) {
        const old = records.get(group);
        if (old) {
            removeAnimationTask(manager, old.task);
            for (const g of old.groups) {
                records.delete(g);
            }
        }
    }

    // Start from the required state right away, so `to` (new groups begin at weight 1) cannot show early.
    setAnimationWeight(from, 1);
    setAnimationWeight(to, 0);

    if (!from.isPlaying) {
        playAnimation(from);
    }
    if (!to.isPlaying) {
        playAnimation(to);
    }

    let elapsedMs = 0;
    const task = createAnimationTask((_manager, deltaMs) => {
        // The first update reads elapsed = 0, so the next frame shows `from` alone.
        const t = durationMs <= 0 ? 1 : Math.min(1, elapsedMs / durationMs);
        setAnimationWeight(from, 1 - t);
        setAnimationWeight(to, t);
        elapsedMs += deltaMs;
    });

    addAnimationTask(manager, task);
    // Run before the group tasks, so the weights are set before the groups are evaluated.
    const index = manager.animations.indexOf(task);
    if (index > 0) {
        manager.animations.splice(index, 1);
        manager.animations.unshift(task);
    }

    const record: HandOverRecord = { task, groups: [from, to] };
    records.set(from, record);
    records.set(to, record);
}
