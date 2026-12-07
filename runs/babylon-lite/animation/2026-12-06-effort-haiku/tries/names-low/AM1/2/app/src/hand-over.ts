import {
    addAnimationTask,
    createAnimationTask,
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

// Last share written to each group by handOver. Used so a new hand-over can
// continue from wherever the previous one currently is.
const shareOf = new WeakMap<AnimationGroup, number>();
// Hand-over currently driving each group.
const activeOf = new WeakMap<AnimationGroup, HandOverRecord>();

function stopRecord(record: HandOverRecord): void {
    removeAnimationTask(record.manager, record.task);
    if (activeOf.get(record.from) === record) activeOf.delete(record.from);
    if (activeOf.get(record.to) === record) activeOf.delete(record.to);
}

export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    // If `to` is already partway through a hand-over (e.g. reversing one), start from its
    // current share so the object does not jump. A fresh `to` has share 0.
    const startShare = shareOf.get(to) ?? 0;

    // Supersede any hand-over still driving either group.
    const existingFrom = activeOf.get(from);
    if (existingFrom) stopRecord(existingFrom);
    const existingTo = activeOf.get(to);
    if (existingTo) stopRecord(existingTo);

    const apply = (share: number): void => {
        shareOf.set(to, share);
        shareOf.set(from, 1 - share);
        setAnimationWeight(to, share);
        setAnimationWeight(from, 1 - share);
    };

    if (!(durationMs > 0)) {
        apply(1);
        return;
    }

    // Show the starting state right away, so the next frame shows `from` alone (for a fresh hand-over).
    apply(startShare);

    let elapsedMs = 0;
    const task = createAnimationTask((_m, deltaMs) => {
        // The share for this frame is based on time elapsed before this frame.
        const t = elapsedMs / durationMs;
        if (t >= 1) {
            apply(1);
            stopRecord(record);
            return;
        }
        apply(startShare + (1 - startShare) * t);
        elapsedMs += deltaMs;
    });

    const record: HandOverRecord = { manager, from, to, task };
    activeOf.set(from, record);
    activeOf.set(to, record);
    addAnimationTask(manager, task);
}
