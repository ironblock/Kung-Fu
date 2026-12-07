import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// The resume function of each group that is frozen now.
const resumes = new WeakMap<AnimationGroup, () => void>();

/**
 * Freezes a playing glTF animation group at its current moment, so that the
 * node positions, rotations and scalings set by hand stay as they are while
 * frames keep rendering. Returns `resume`, which plays the group on from that
 * moment at its own speedRatio. End a freeze with `resume`, not playAnimation.
 *
 * Pausing does not freeze a glTF group: a paused group still writes its pose
 * on every update (animation-notes.md, note 27). Stopping is used instead,
 * because a stopped group does not write its pose. stopAnimation rewinds the
 * clip, so the time is saved here and set back on resume; playAnimation then
 * clears the stop.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const existing = resumes.get(group);
    if (existing) {
        return existing;
    }

    const frozenTime = group.currentTime;
    stopAnimation(group);

    const resume = (): void => {
        if (resumes.get(group) !== resume) {
            return; // already resumed
        }
        resumes.delete(group);
        group.currentTime = frozenTime;
        playAnimation(group);
    };
    resumes.set(group, resume);
    return resume;
}
