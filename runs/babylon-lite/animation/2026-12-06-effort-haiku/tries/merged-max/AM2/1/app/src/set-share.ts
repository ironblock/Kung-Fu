import { fadeAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// Length of the hold. Any positive length holds the weight, because the fade runs
// from share to share. Zero is avoided: the library's behavior for it is not documented.
const HOLD_MS = 1;

/**
 * Sets `group`'s weight to `share` at once, replacing any fade under way on this group.
 * Fades of other groups are not affected.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!(share >= 0 && share <= 1)) {
        throw new RangeError(`share must be between 0 and 1, got ${share}`);
    }
    // Writing group.weight alone is not enough: a fade under way rewrites it on every
    // update. A new fade on the same group replaces that fade, and its `from` is applied
    // at once. Going from share to share keeps the weight at share for the hold, and
    // nothing writes it afterwards.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: HOLD_MS });
}
