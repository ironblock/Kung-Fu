import type { AnimationGroup } from "@babylonjs/lite";
import { pauseAnimation, playAnimation } from "@babylonjs/lite";

/**
 * Freezes a playing animation group at its current moment so that node
 * transforms set by hand are not overwritten while frames keep rendering.
 *
 * Returns `resume`, which continues the clip from the frozen moment at the
 * group's own speedRatio and loop settings.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;

    pauseAnimation(group);

    let resumed = false;

    return function resume(): void {
        if (resumed) {
            return;
        }
        resumed = true;

        group.currentTime = frozenTime;
        playAnimation(group);
    };
}
