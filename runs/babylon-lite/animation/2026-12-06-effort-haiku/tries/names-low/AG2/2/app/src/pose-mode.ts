import type { AnimationGroup } from "@babylonjs/lite";
import { pauseAnimation, playAnimation } from "@babylonjs/lite";

/**
 * Freezes a playing animation group at its current moment so node transforms
 * set by hand are not overwritten by the clip. Returns `resume`, which sets the
 * group back to the frozen time and plays it on at the group's own speedRatio.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;
    pauseAnimation(group);

    return function resume(): void {
        group.currentTime = frozenTime;
        playAnimation(group);
    };
}
