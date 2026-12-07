import {
    addAnimationGroup,
    getAnimationGroupOwner,
    getAnimationGroups,
    goToFrame,
    playAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Restarts a finished one-shot animation group from its first frame.
 *
 * Works for both kinds of one-shot clip:
 * - property clips on an AnimationManager (ticked by updateAnimationManager), and
 * - glTF clips (ticked by the scene while it renders).
 *
 * The group's speedRatio and loopAnimation settings are left untouched.
 */
export function playAgain(group: AnimationGroup): void {
    // Move the group back to its first frame while it is stopped at its end.
    goToFrame(group, 0);

    // A property clip may have been removed from its manager when it finished.
    // Put it back so the per-frame update advances it again.
    const owner = getAnimationGroupOwner(group);
    if (owner !== undefined && !getAnimationGroups(owner).includes(group)) {
        addAnimationGroup(owner, group);
    }

    playAnimation(group);
}
