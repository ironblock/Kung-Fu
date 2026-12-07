import { fadeAnimationWeight, setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets a group's weight to `share` now. It stays there on later updates until
 * something else changes it, such as a later fade on this group.
 *
 * A fade still running on the group would tween its weight away on the next update,
 * so it is replaced by a fade from `share` to `share`. Fades on other groups are
 * left alone.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    // Set first: an out-of-range share throws here, before the running fade is touched.
    setAnimationWeight(group, share);
    // from and to are both share, so each update leaves the weight at share. The duration
    // is positive because the notes do not say how zero behaves.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 1 });
}
