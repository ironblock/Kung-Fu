import type { AnimationGroup } from "@babylonjs/lite";
import { playAnimation, stopAnimation } from "@babylonjs/lite";

/**
 * Freezes a playing glTF animation group at its current moment so that
 * node transforms set by our code are not overwritten by the clip.
 *
 * A paused glTF group still writes its pose on every update (animation-notes 27),
 * so pausing is not enough. A stopped group takes no part in updates, so we use
 * stopAnimation, which resets currentTime; we save the time beforehand and
 * restore it on resume.
 *
 * Returns `resume`, which plays the clip on from the frozen moment at its own
 * speedRatio.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;

    stopAnimation(group);

    return () => {
        // Set the time before playing so playAnimation continues from it
        // rather than restarting. speedRatio and loopAnimation are untouched.
        group.currentTime = frozenTime;
        playAnimation(group);
    };
}
