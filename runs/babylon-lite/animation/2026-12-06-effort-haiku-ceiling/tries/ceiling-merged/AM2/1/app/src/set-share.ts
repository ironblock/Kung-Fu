import { fadeAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Length of the fade that holds the weight. It must be above 0: the notes do
 * not say how a fade with durationMs 0 behaves (it could divide 0 by 0).
 * The fade goes from `share` to `share`, so its length does not change the
 * weight on any frame; a short fade just ends quickly.
 */
const HOLD_MS = 1;

/**
 * Sets `group`'s blend weight on `manager` to `share` (0..1) at once and keeps
 * it there.
 *
 * Assigning `group.weight` alone is not enough. A fade already running on this
 * group would move the weight again at the start of the next update, before
 * the groups are mixed, so that frame would not use `share`.
 *
 * Starting a new fade on the same group replaces the old one, and its `from`
 * is applied at once (note 13). A fade from `share` to `share` therefore:
 * - cancels whatever fade this group had,
 * - sets the weight to `share` now, so the next update mixes with it,
 * - keeps it at `share` on every later frame.
 * Fades of other groups are left alone. A later fadeAnimationWeight on this
 * group replaces this one and works as usual.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: HOLD_MS });
    // `from` already did this; set it anyway so the weight is `share` right after this call.
    group.weight = share;
}
