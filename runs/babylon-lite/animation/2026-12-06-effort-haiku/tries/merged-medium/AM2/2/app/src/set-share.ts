import { fadeAnimationWeight, setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets a group's weight (share) immediately and keeps it there, cancelling any
 * library fade that is running on this group. Other groups' fades are not touched.
 *
 * setAnimationWeight throws unless share is finite and within [0, 1].
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    // Set the weight now, so the next update already mixes with `share`.
    setAnimationWeight(group, share);

    // A new fade on the same group replaces the running one. Fading from `share`
    // to `share` writes the same weight on every later update, so the weight stays
    // at `share`. Because the fade is replaced, a later fade on this group starts
    // from the current weight as usual.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 1 });
}
