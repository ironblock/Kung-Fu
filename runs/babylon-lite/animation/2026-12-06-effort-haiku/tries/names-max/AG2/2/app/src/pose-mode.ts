import {
    AnimationGroupMaskMode,
    createAnimationGroupMask,
    pauseAnimation,
    playAnimation,
    type AnimationGroup,
} from "@babylonjs/lite";

// Groups currently frozen by freezeForPosing, mapped to their resume function.
const frozenGroups = new WeakMap<AnimationGroup, () => void>();

/**
 * Freezes a playing clip at its current moment, so the app's changes to the
 * model's nodes are not overwritten while the scene keeps rendering.
 *
 * The returned `resume` plays the clip on from the frozen moment, at the
 * group's existing speedRatio. Calling freezeForPosing again on a frozen group
 * returns the same resume function.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const existing = frozenGroups.get(group);
    if (existing) {
        return existing;
    }

    // The mask matches targets by name, so a target without a name may not be held.
    if (group.targetedAnimations.some((target) => !target.targetName)) {
        console.warn(`freezeForPosing: "${group.name}" has unnamed targets; they may keep animating while frozen.`);
    }

    const wasPlaying = group.isPlaying;
    const frozenTime = group.currentTime;
    const originalMask = group.mask;

    // Include no targets, so the group should write no node. The mask is set
    // before pausing so nothing evaluated during the pause can reach a node.
    group.mask = createAnimationGroupMask([], AnimationGroupMaskMode.Include);
    if (wasPlaying) {
        pauseAnimation(group);
    }

    let resumed = false;
    const resume = (): void => {
        if (resumed) {
            return;
        }
        resumed = true;
        frozenGroups.delete(group);

        // Restore the mask first so the clip can drive nodes again.
        // speedRatio is never changed.
        group.mask = originalMask;
        if (wasPlaying) {
            playAnimation(group);
        }
        // Set the time last, because starting playback may reset or advance it.
        group.currentTime = frozenTime;
    };

    frozenGroups.set(group, resume);
    return resume;
}
