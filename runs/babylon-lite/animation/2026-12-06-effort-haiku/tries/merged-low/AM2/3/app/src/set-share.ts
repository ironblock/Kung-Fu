import {
    fadeAnimationWeight,
    setAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Sets a group's share (weight) at once and keeps it there.
 *
 * setAnimationWeight writes the weight immediately, so the next update already
 * mixes the group at `share`. A fade on the group, if one is under way, is
 * replaced by a fade from `share` to `share`. That fade holds the weight at
 * `share` on every later frame and ends by itself. Fades of other groups are
 * not touched, and a later fadeAnimationWeight or crossFadeAnimationGroups on
 * this group replaces the hold as usual.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    // Throws unless share is finite and within [0, 1].
    setAnimationWeight(group, share);
    // Replaces any fade in progress on this group. The duration must be
    // positive; the hold is a no-op tween from share to share.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 1 });
}
