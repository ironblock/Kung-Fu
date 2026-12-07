import {
    AnimationGroupMaskMode,
    createAnimationGroupMask,
    pauseAnimation,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Freezes a playing animation group so that node transforms set by our own
 * code are not overwritten while the scene keeps rendering.
 *
 * The group is paused at its current time, and a mask that retains no targets
 * is installed so the group writes nothing to the nodes. The group's previous
 * mask and time are saved and restored by the returned `resume` function, which
 * plays the group on from the frozen moment at its existing speedRatio.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;
    const previousMask: AnimationGroupMask | undefined = group.mask;

    pauseAnimation(group);
    group.mask = createAnimationGroupMask([], AnimationGroupMaskMode.Include);
    group.currentTime = frozenTime;

    let resumed = false;

    return function resume(): void {
        if (resumed) {
            return;
        }
        resumed = true;

        group.mask = previousMask;
        playAnimation(group);
        // Set the time after playing in case playAnimation rewinds the clip.
        group.currentTime = frozenTime;
    };
}
