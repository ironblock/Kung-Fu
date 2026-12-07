import {
    addAnimationGroup,
    createAnimationManager,
    pauseAnimation,
    playAnimation,
    removeAnimationGroup,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Freezes a playing glTF animation group so that node transforms set by
 * our code are not overwritten while the scene keeps rendering.
 *
 * A paused glTF group still writes its pose on every scene update, and the
 * scene only skips a group once a manager holds it. So the group is moved
 * into a private manager that nobody updates. Its time stops advancing and
 * nothing writes its pose until `resume` is called.
 *
 * Returns `resume`, which hands the group back to its previous owner (or to
 * the scene if it had none) and plays it on from the frozen moment.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const originalOwner: AnimationManager | undefined = group._animationManager;
    const holder = createAnimationManager();

    pauseAnimation(group);
    if (originalOwner) {
        removeAnimationGroup(originalOwner, group);
    }
    addAnimationGroup(holder, group);

    let resumed = false;

    return function resume(): void {
        if (resumed) {
            return;
        }
        resumed = true;

        removeAnimationGroup(holder, group);
        // Make sure the group no longer claims the private holder, so the
        // scene (or the original owner) takes it back.
        if (group._animationManager === holder) {
            group._animationManager = undefined;
        }
        if (originalOwner) {
            addAnimationGroup(originalOwner, group);
        }

        playAnimation(group);
    };
}
