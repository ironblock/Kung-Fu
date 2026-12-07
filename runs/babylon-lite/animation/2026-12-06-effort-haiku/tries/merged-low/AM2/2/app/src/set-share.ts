import {
    fadeAnimationWeight,
    setAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Sets a group's weight (share) at once and cancels any weight fade that is
 * under way for it, so the value holds on every later frame.
 *
 * Other groups' fades are not affected. A later fadeAnimationWeight or
 * crossFadeAnimationGroups call on this group works as usual.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    // Throws for a non-finite share or one outside [0, 1], before any state changes.
    setAnimationWeight(group, share);

    // A new fade on the same group replaces the running one. This fade goes
    // from share to share, so it holds the weight and ends on the next update.
    // A tiny positive duration avoids a divide-by-zero in the tween.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 1 });

    // Set again in case the fade call touched the weight.
    group.weight = share;
}
