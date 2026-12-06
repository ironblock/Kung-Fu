import { setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets a group's share (weight) immediately, so the next frame's blend uses it.
 *
 * NOTE: this only sets the weight. If a fade started with fadeAnimationWeight /
 * crossFadeAnimationGroups is still running for this group, it may overwrite the
 * weight on later frames. The declarations do not expose how a fade is stored, so
 * cancelling it here is not implemented yet. See the review notes.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!(share >= 0 && share <= 1)) {
        throw new RangeError(`share must be between 0 and 1, got ${share}`);
    }
    setAnimationWeight(group, share);
}
