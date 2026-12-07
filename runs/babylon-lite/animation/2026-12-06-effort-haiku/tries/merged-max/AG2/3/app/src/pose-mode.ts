import {
    addAnimationGroup,
    createAnimationManager,
    pauseAnimation,
    playAnimation,
    removeAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// The resume function for each group that is currently frozen.
const activeResumes = new WeakMap<AnimationGroup, () => void>();

/**
 * Freezes a playing glTF clip at its current moment, so that node transforms
 * set by the caller stay as set while the scene keeps rendering. The returned
 * `resume` plays the clip on from that moment, at its own speedRatio, and lets
 * it drive the nodes again.
 *
 * Pausing alone is not enough: a paused glTF group still writes its pose on
 * every update (animation-notes.md, note 27). Masks are not enough either: a
 * masked-out node is set to its rest pose on every tick (note 33), and
 * stopAnimation resets currentTime (note 7). So the group is parked in a private
 * manager that is never updated. The scene skips a group that a manager holds
 * (note 28), so nothing advances or writes it until resume takes it back out.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const existing = activeResumes.get(group);
    if (existing) {
        return existing;
    }

    // The manager that owns the group, if any (note 5). addAnimationGroup throws
    // for a group another manager owns (note 47), so detach it from there first.
    const owner = group._animationManager;
    const wasPlaying = group.isPlaying;
    if (owner) {
        removeAnimationGroup(owner, group);
    }
    if (wasPlaying) {
        pauseAnimation(group);
    }

    // Nothing ever updates this manager, so the group neither advances nor writes.
    const parking = createAnimationManager();
    addAnimationGroup(parking, group);

    const resume = (): void => {
        if (activeResumes.get(group) !== resume) {
            return; // Already resumed, so this call does nothing.
        }
        activeResumes.delete(group);
        removeAnimationGroup(parking, group);
        if (owner) {
            addAnimationGroup(owner, group);
        }
        if (wasPlaying) {
            // Continues from the frozen currentTime at the clip's own speedRatio.
            playAnimation(group);
        }
    };

    activeResumes.set(group, resume);
    return resume;
}
