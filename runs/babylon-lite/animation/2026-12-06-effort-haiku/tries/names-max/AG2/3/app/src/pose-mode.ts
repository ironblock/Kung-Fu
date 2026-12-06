import {
    addAnimationGroup,
    getAnimationGroupOwner,
    pauseAnimation,
    playAnimation,
    removeAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// Resume function of each group that is currently frozen. A repeated freeze of the
// same group returns the existing resume function, so the group is not registered twice.
const activeFreezes = new WeakMap<AnimationGroup, () => void>();

/**
 * Freezes a playing animation group at its current moment, so that the position,
 * rotation and scaling set on its nodes are kept while frames keep rendering.
 * Returns `resume`, which plays the clip on from the frozen moment at its own speed.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const existing = activeFreezes.get(group);
    if (existing) {
        return existing;
    }

    const manager = getAnimationGroupOwner(group);
    if (!manager) {
        throw new Error("freezeForPosing: the animation group is not owned by an animation manager");
    }

    const frozenTime = group.currentTime;

    // Stop the clock, then take the group out of the update loop so that no frame
    // evaluates its pose and writes it over the node transforms.
    pauseAnimation(group);
    removeAnimationGroup(manager, group);

    const resume = (): void => {
        if (activeFreezes.get(group) !== resume) {
            return; // Already resumed.
        }
        addAnimationGroup(manager, group);
        // Play before restoring the time, in case playing restarts or clamps the clip.
        playAnimation(group);
        group.currentTime = frozenTime;
        activeFreezes.delete(group);
    };

    activeFreezes.set(group, resume);
    return resume;
}
