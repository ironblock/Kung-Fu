import {
    fadeAnimationWeight,
    setAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Sets a group's weight (share) at once and holds it there.
 *
 * - The weight is written immediately, so the next frame already mixes with `share`.
 * - Any fade still running on this group is replaced by a zero-change fade
 *   (from = to = share), so it cannot move the weight on later frames.
 *   That fade ends after one millisecond. Fades of other groups are untouched.
 * - A later library fade on this group replaces this one and works as usual.
 *
 * `setAnimationWeight` throws if `share` is not finite or is outside [0, 1].
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    setAnimationWeight(group, share);
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 1 });
}
