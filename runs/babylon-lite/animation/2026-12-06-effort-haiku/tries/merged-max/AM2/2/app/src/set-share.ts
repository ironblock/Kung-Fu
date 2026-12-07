import { fadeAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// The hold fade starts and ends at `share`, so it does not move the weight.
// Its length only has to be positive.
const HOLD_FADE_MS = 1;

/**
 * Sets the group's weight to `share` now and cancels any fade running on it.
 * Fades on other groups are not affected.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!Number.isFinite(share) || share < 0 || share > 1) {
        throw new RangeError(`share must be a number from 0 to 1, got ${share}`);
    }
    // A new fade replaces the group's running fade. Starting and ending at `share`,
    // it takes the weight over and leaves it at `share` in the updates that follow.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: HOLD_FADE_MS });
    // `from` is applied at once; setting the weight too makes it `share` on return.
    group.weight = share;
}
