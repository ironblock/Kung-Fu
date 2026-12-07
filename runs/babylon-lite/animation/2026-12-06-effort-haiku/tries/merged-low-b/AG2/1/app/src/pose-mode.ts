import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Freezes a playing glTF animation group at its current moment so that
 * node transforms set by our code are not overwritten by the clip.
 * Returns `resume`, which continues the clip from the frozen moment at
 * the group's own speedRatio.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;

    // stopAnimation writes nothing and resets currentTime to the start,
    // so restore the frozen moment straight after it.
    stopAnimation(group);
    group.currentTime = frozenTime;

    let resumed = false;

    return () => {
        if (resumed) {
            return;
        }
        resumed = true;

        // A seek before playAnimation makes playback continue from this time.
        group.currentTime = frozenTime;
        playAnimation(group);
    };
}
