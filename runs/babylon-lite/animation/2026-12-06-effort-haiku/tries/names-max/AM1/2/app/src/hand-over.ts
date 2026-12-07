import {
    addAnimationGroup,
    addAnimationTask,
    createAnimationTask,
    getAnimationGroupOwner,
    getAnimationGroups,
    playAnimation,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

/**
 * Groups that animate the same object. Each member's weight is its share of the object,
 * and the shares always add up to 1.
 */
interface Blend {
    /** Share of each member, as last written to its group. */
    readonly shares: Map<AnimationGroup, number>;
    /** The handover in progress, if any. */
    ramp: Ramp | undefined;
}

interface Ramp {
    /** The group the object is being handed to. */
    readonly target: AnimationGroup;
    /** Shares when the handover was requested. */
    readonly startShares: ReadonlyMap<AnimationGroup, number>;
    readonly durationMs: number;
    /** Time since the handover was requested. */
    elapsedMs: number;
    /** True until the first frame after the request has been shown. */
    held: boolean;
}

interface ManagerState {
    /** Per-frame step that drives every handover on the manager. */
    readonly task: AnimationTask;
    /** The blend that each group taking part in a handover belongs to. */
    readonly blendOf: Map<AnimationGroup, Blend>;
    /** Blends with a handover in progress. */
    readonly ramping: Set<Blend>;
}

const stateByManager = new WeakMap<AnimationManager, ManagerState>();

/**
 * Hands the object animated by `from` over to `to`, across `durationMs`.
 *
 * The first frame after the call shows the object as it was at the call: `from` alone,
 * for an ordinary handover. From then on, `to`'s share grows linearly with the time since
 * the call and reaches 1 at `durationMs`, while `from`'s falls to 0. Both groups keep
 * playing and stay on the manager.
 *
 * Calling again while a handover is running is fine. The new one starts from the shares
 * on show at that moment, so the object does not jump.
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
        throw new Error("handOver: from and to must be different groups");
    }

    const state = stateFor(manager);
    const fromBlend = state.blendOf.get(from);
    const toBlend = state.blendOf.get(to);
    if (fromBlend && toBlend && fromBlend !== toBlend) {
        throw new Error("handOver: from and to are in separate handovers, so they cannot be blended");
    }
    const blend: Blend = fromBlend ?? toBlend ?? {
        shares: new Map<AnimationGroup, number>(),
        ramp: undefined,
    };

    attach(manager, from);
    attach(manager, to);
    ensurePlaying(from);
    ensurePlaying(to);

    if (!blend.shares.has(from)) {
        // `from` has taken no part in a handover, so it is the group on show, alone.
        for (const member of blend.shares.keys()) {
            blend.shares.set(member, 0);
        }
        blend.shares.set(from, 1);
    }
    if (!blend.shares.has(to)) {
        blend.shares.set(to, 0);
    }

    blend.ramp = { target: to, startShares: new Map(blend.shares), durationMs, elapsedMs: 0, held: true };
    state.ramping.add(blend);
    for (const [member, share] of blend.shares) {
        state.blendOf.set(member, blend);
        setShare(blend, member, share);
    }

    state.task.active = true;
    if (!manager.animations.includes(state.task)) {
        addAnimationTask(manager, state.task);
    }
}

function stateFor(manager: AnimationManager): ManagerState {
    let state = stateByManager.get(manager);
    if (!state) {
        const ramping = new Set<Blend>();
        const task = createAnimationTask((_manager, deltaMs) => stepRamps(ramping, deltaMs));
        state = { task, blendOf: new Map(), ramping };
        stateByManager.set(manager, state);
    }
    return state;
}

/** Advances every handover in progress by one frame of `deltaMs`. */
function stepRamps(ramping: Set<Blend>, deltaMs: number): void {
    for (const blend of ramping) {
        const ramp = blend.ramp;
        if (!ramp) {
            ramping.delete(blend);
            continue;
        }
        if (deltaMs > 0) {
            ramp.elapsedMs += deltaMs;
        }
        if (ramp.held) {
            // The object is still shown as it was at the call, however short this frame is.
            ramp.held = false;
            continue;
        }
        const progress = ramp.durationMs > 0 ? Math.min(ramp.elapsedMs / ramp.durationMs, 1) : 1;
        for (const [member, startShare] of ramp.startShares) {
            const endShare = member === ramp.target ? 1 : 0;
            const share = progress === 1 ? endShare : startShare + (endShare - startShare) * progress;
            setShare(blend, member, share);
        }
        if (progress === 1) {
            blend.ramp = undefined;
            ramping.delete(blend);
        }
    }
}

function setShare(blend: Blend, group: AnimationGroup, share: number): void {
    blend.shares.set(group, share);
    setAnimationWeight(group, share);
}

/** Puts the group on `manager` unless it is there already. */
function attach(manager: AnimationManager, group: AnimationGroup): void {
    const owner = getAnimationGroupOwner(group);
    if (owner && owner !== manager) {
        throw new Error("handOver: a group belongs to a different animation manager");
    }
    if (!getAnimationGroups(manager).includes(group)) {
        addAnimationGroup(manager, group);
    }
}

/** Both groups must play for the blend to show them, so start any that is not. */
function ensurePlaying(group: AnimationGroup): void {
    if (!group.isPlaying) {
        playAnimation(group);
    }
}
