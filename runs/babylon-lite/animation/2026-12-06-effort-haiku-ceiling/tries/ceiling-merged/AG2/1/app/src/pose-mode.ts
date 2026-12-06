import type { AnimationGroup } from "@babylonjs/lite";
import { playAnimation, stopAnimation } from "@babylonjs/lite";

/**
 * Freezes a playing glTF animation group at its current moment so the
 * model's nodes can be posed by hand, and returns a function that resumes it.
 *
 * Why stopAnimation and not pauseAnimation (or speedRatio = 0):
 * a paused glTF group still writes its pose at currentTime on every update,
 * and a group at speed 0 is still playing, so either one would overwrite any
 * position / rotation / scaling we set on the nodes each frame. A stopped
 * group writes nothing, so hand-set values stay exactly as set.
 *
 * stopAnimation resets currentTime to the start, so the frozen moment is
 * saved first and put back on resume. playAnimation is the only call that
 * clears the stop (setting isPlaying = true does not). currentTime is written
 * after playAnimation, and the next scene update advances from there by
 * delta * speedRatio. speedRatio is never touched, so the clip keeps its own
 * speed.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;
    stopAnimation(group);

    let resumed = false;
    return function resume(): void {
        // Only the first call resumes, so a second call cannot jump the clip
        // back to the frozen moment.
        if (resumed) {
            return;
        }
        resumed = true;
        playAnimation(group);
        group.currentTime = frozenTime;
    };
}
