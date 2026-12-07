import { setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

// Assumes, without having checked the library source, that a fade is an animation task in
// manager.animations that writes group.weight from its _update. We can't tell which task writes
// which group's weight, so every task present when setShareNow runs is muted for that group: its
// writes to the group's weight are dropped. Tasks added after that are not muted, so a later fade
// on the group works as usual.

interface WeightGuard {
    /** Stored weight, used when the group has no accessor of its own. */
    value: number;
    /** Tasks that were on the manager when the share was last set. Their weight writes are dropped. */
    readonly muted: WeakSet<AnimationTask>;
}

const guards = new WeakMap<AnimationGroup, WeightGuard>();
const instrumented = new WeakSet<AnimationTask>();
/** The task whose update is running right now, if any. */
let runningTask: AnimationTask | undefined;

/**
 * Sets the group's weight to `share` now and keeps it there, overriding any fade that is already
 * running on `manager`. Fades started after this call work as usual.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!(share >= 0 && share <= 1)) {
        throw new RangeError(`share must be between 0 and 1, got ${share}`);
    }
    const guard = guardWeight(group);
    for (const task of manager.animations) {
        instrument(task);
        guard.muted.add(task);
    }
    // Our own write is never muted, even when this is called from inside a task update.
    const outer = runningTask;
    runningTask = undefined;
    try {
        setAnimationWeight(group, share);
    } finally {
        runningTask = outer;
    }
}

/** Replaces the group's `weight` with an accessor that drops writes from muted tasks. */
function guardWeight(group: AnimationGroup): WeightGuard {
    const existing = guards.get(group);
    if (existing) {
        return existing;
    }
    const inherited = findDescriptor(group, "weight");
    const guard: WeightGuard = { value: group.weight, muted: new WeakSet<AnimationTask>() };
    Object.defineProperty(group, "weight", {
        configurable: true,
        enumerable: true,
        get(): number {
            return inherited?.get ? inherited.get.call(group) : guard.value;
        },
        set(next: number): void {
            if (runningTask !== undefined && guard.muted.has(runningTask)) {
                return;
            }
            if (inherited?.set) {
                inherited.set.call(group, next);
            } else {
                guard.value = next;
            }
        },
    });
    guards.set(group, guard);
    return guard;
}

/** Wraps a task's update so that `runningTask` names the task for as long as it runs. */
function instrument(task: AnimationTask): void {
    if (instrumented.has(task)) {
        return;
    }
    instrumented.add(task);
    const update = task._update;
    task._update = (...args: Parameters<AnimationTask["_update"]>): void => {
        const outer = runningTask;
        runningTask = task;
        try {
            update.apply(task, args);
        } finally {
            runningTask = outer;
        }
    };
}

function findDescriptor(target: object, key: string): PropertyDescriptor | undefined {
    for (let obj: object | null = target; obj !== null; obj = Object.getPrototypeOf(obj)) {
        const descriptor = Object.getOwnPropertyDescriptor(obj, key);
        if (descriptor) {
            return descriptor;
        }
    }
    return undefined;
}
