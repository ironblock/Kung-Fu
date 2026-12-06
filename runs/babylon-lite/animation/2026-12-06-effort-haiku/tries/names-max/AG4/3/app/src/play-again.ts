import {
    addAnimationGroup,
    getAnimationGroupOwner,
    getAnimationGroups,
    goToFrame,
    playAnimation,
    type AnimationGroup,
} from "@babylonjs/lite";

/**
 * Plays a one-shot clip again from its first frame, to its end.
 * The clip keeps its own speedRatio and loop setting.
 */
export function playAgain(group: AnimationGroup): void {
    // A property clip only advances while its manager ticks it, so it must be
    // registered with that manager. Add it back only when it is missing, so it
    // is never registered twice. Clips with no owner (glTF clips, which the
    // scene ticks as it renders) are left alone.
    const owner = getAnimationGroupOwner(group);
    if (owner !== undefined && !getAnimationGroups(owner).includes(group)) {
        addAnimationGroup(owner, group);
    }

    goToFrame(group, 0);
    playAnimation(group);
}
