import { setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets `group`'s share on `manager` now: its weight becomes `share` at once, so the next
 * `updateAnimationManager` call mixes with it. Does not step the manager.
 *
 * Known gap: this does not stop a fade already running on `group` (started with
 * `fadeAnimationWeight`). The declarations expose no way to find or cancel one group's fade, so
 * that fade is likely to overwrite `share` on the next frame. `manager` is in the signature for
 * that cancellation and is not used yet.
 *
 * @throws RangeError if `share` is not a number between 0 and 1.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!(share >= 0 && share <= 1)) {
        throw new RangeError(`share must be a number between 0 and 1, got ${share}`);
    }
    setAnimationWeight(group, share);
}
