import { setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets `group`'s share (its weight in the mix on `manager`) right away.
 *
 * Unverified: this is only correct if `setAnimationWeight` also stops a weight
 * fade that is already running on `group`. Otherwise that fade overwrites `share`
 * on the next update. The animation declarations don't say which is the case,
 * and the library source isn't available here to check.
 *
 * This adds no state of its own, so later fades on the group are unaffected, and
 * fades on other groups are not touched. `manager` is not used yet.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
  if (!Number.isFinite(share) || share < 0 || share > 1) {
    throw new RangeError(`share must be between 0 and 1, got ${share}`);
  }
  setAnimationWeight(group, share);
}
