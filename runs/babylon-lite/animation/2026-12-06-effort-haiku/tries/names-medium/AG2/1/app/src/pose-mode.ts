import { pauseAnimation, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Freezes a playing animation group at its current moment so that node
 * transforms set by application code are not overwritten by the clip.
 *
 * Returns `resume`, which continues the clip from the frozen moment at the
 * group's own speedRatio and lets it drive the nodes again.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;
    const frozenSpeed = group.speedRatio;

    pauseAnimation(group);

    return function resume(): void {
        // Restore the frozen moment and speed before playing again, so the
        // clip continues from where it was frozen.
        group.currentTime = frozenTime;
        group.speedRatio = frozenSpeed;
        playAnimation(group);
    };
}
