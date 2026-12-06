import { pauseAnimation, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Freezes a playing animation group at its current moment so that transforms
 * set by hand on its nodes are not overwritten while frames keep rendering.
 *
 * Returns `resume`, which continues the clip from the frozen moment at the
 * group's own speedRatio. Calling `resume` more than once is harmless.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;

    pauseAnimation(group);

    let frozen = true;

    return function resume(): void {
        if (!frozen) {
            return;
        }
        frozen = false;

        // Continue from the frozen moment, not from wherever the clip
        // might have been left, then play at the unchanged speedRatio.
        group.currentTime = frozenTime;
        playAnimation(group);
    };
}
