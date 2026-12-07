import { addAnimationTask, createAnimationTask, fadeAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

type AnimationTaskHandle = ReturnType<typeof createAnimationTask>;

/** Each entry's weight moves from its start to its target over the same time, so the set keeps summing to 1. */
interface Ramp {
    readonly groups: readonly AnimationGroup[];
    readonly starts: readonly number[];
    readonly targets: readonly number[];
    readonly durationMs: number;
}

/**
 * The groups handed over among each other on one object. Their weights are
 * shares of that object, so they always add up to 1. A handover therefore
 * ramps every member, not just the two it names; otherwise a group left over
 * from an earlier handover would keep its share.
 */
interface Blend {
    readonly manager: AnimationManager;
    readonly groups: AnimationGroup[];
    ramp?: Ramp;
    task?: AnimationTaskHandle;
}

const blendOf = new WeakMap<AnimationGroup, Blend>();

function clampWeight(value: number): number {
    return Math.min(1, Math.max(0, value));
}

/**
 * Starts the blend's ramp in the next update. The task runs after that
 * update's weighted blend, so that update is drawn with the weights that
 * handOver set. The fades it starts are first stepped in the update after.
 */
function scheduleRamp(blend: Blend): void {
    const task =
        blend.task ??
        (blend.task = createAnimationTask((manager, _deltaMs, self) => {
            // The task stays in manager.animations, inactive, until the next handOver.
            self.active = false;
            const ramp = blend.ramp;
            blend.ramp = undefined;
            if (!ramp) {
                return;
            }
            ramp.groups.forEach((group, i) => {
                if (ramp.starts[i] !== ramp.targets[i]) {
                    fadeAnimationWeight(manager, group, {
                        from: ramp.starts[i],
                        to: ramp.targets[i],
                        durationMs: ramp.durationMs,
                    });
                }
            });
        }));
    if (!blend.manager.animations.includes(task)) {
        addAnimationTask(blend.manager, task);
    }
    task.active = true;
}

/**
 * Hands the object over from `from` to `to` over `durationMs` of manager time.
 *
 * After a call made while no handover is running, the next update draws `from`
 * alone. The share of `to` then grows linearly with the time of the updates
 * that follow that one, reaches 1 after `durationMs`, and stays there. A call
 * made while a handover is running starts from the shares drawn at that moment,
 * so the object does not jump. A duration of 0 switches at once.
 */
export function handOver(
    manager: AnimationManager,
    from: AnimationGroup,
    to: AnimationGroup,
    durationMs: number,
): void {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
        throw new RangeError(`handOver: durationMs must be a finite number of 0 or more, got ${durationMs}`);
    }
    if (from === to) {
        throw new RangeError("handOver: from and to must be different groups");
    }

    const fromBlend = blendOf.get(from);
    const toBlend = blendOf.get(to);
    if (fromBlend && toBlend && fromBlend !== toBlend) {
        throw new Error("handOver: from and to are already in different handovers");
    }
    const blend: Blend = fromBlend ?? toBlend ?? { manager, groups: [] };
    if (blend.manager !== manager) {
        throw new Error("handOver: the groups belong to a different AnimationManager");
    }

    // A group in no blend has no share of ours yet, and its reported weight is
    // not a share (a new group reports 1). So `to` starts at 0, and `from` takes
    // whatever the groups already in the blend leave over.
    const fresh = [from, to].filter((group) => !blendOf.has(group));
    let knownSum = 0;
    for (const group of blend.groups) {
        knownSum += group.weight;
    }
    for (const group of fresh) {
        blend.groups.push(group);
        blendOf.set(group, blend);
    }

    const groups = blend.groups;
    const starts = groups.map((group) => {
        if (!fresh.includes(group)) {
            return group.weight;
        }
        return group === to ? 0 : clampWeight(1 - knownSum);
    });
    const targets = groups.map((group) => (group === to ? 1 : 0));

    if (durationMs === 0) {
        groups.forEach((group, i) => {
            group.weight = targets[i];
            // Replaces any fade still running on the group, which would otherwise move it again.
            fadeAnimationWeight(manager, group, { from: targets[i], to: targets[i], durationMs: 1 });
        });
        blend.ramp = undefined;
        if (blend.task) {
            blend.task.active = false;
        }
        return;
    }

    groups.forEach((group, i) => {
        group.weight = starts[i];
        // Replaces any fade still running on the group, so that its next step
        // does not move the weight away from the start weight set here.
        fadeAnimationWeight(manager, group, { from: starts[i], to: starts[i], durationMs });
    });
    blend.ramp = { groups: groups.slice(), starts, targets, durationMs };
    scheduleRamp(blend);
}
