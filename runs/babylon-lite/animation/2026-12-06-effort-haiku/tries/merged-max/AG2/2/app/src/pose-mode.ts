import {
    addAnimationGroup,
    createAnimationManager,
    pauseAnimation,
    playAnimation,
    removeAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// The resume function of each clip that is frozen right now.
const frozenClips = new WeakMap<AnimationGroup, () => void>();

/**
 * Freezes a playing glTF animation group at its current time, so that node
 * transforms set by our code are not overwritten while the scene renders.
 *
 * Returns `resume`. It plays the clip on from the frozen moment, at the clip's
 * own speed, and lets the clip drive the nodes again.
 *
 * Pausing alone is not enough, because a paused glTF group still writes its
 * pose on every update. The scene skips a clip that a manager holds, and a
 * manager only advances its clips when it is updated. So the clip is moved into
 * a fresh manager that is never updated, and moved out again on resume.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const existing = frozenClips.get(group);
    if (existing) {
        return existing;
    }

    // If another manager already holds the clip, take it out so that manager
    // cannot drive it while frozen. Resume puts it back.
    const previousOwner = group._animationManager;
    if (previousOwner) {
        removeAnimationGroup(previousOwner, group);
    }

    // Nothing calls updateAnimationManager on this manager, so the clip neither
    // advances nor writes to the nodes while frozen.
    const holder = createAnimationManager();
    // Keeps currentTime. speedRatio and loopAnimation are not touched.
    pauseAnimation(group);
    addAnimationGroup(holder, group);

    const resume = (): void => {
        // Only the current freeze of this clip can be resumed, and only once.
        if (frozenClips.get(group) !== resume) {
            return;
        }
        frozenClips.delete(group);
        removeAnimationGroup(holder, group);
        if (previousOwner) {
            addAnimationGroup(previousOwner, group);
        }
        playAnimation(group);
    };

    frozenClips.set(group, resume);
    return resume;
}
