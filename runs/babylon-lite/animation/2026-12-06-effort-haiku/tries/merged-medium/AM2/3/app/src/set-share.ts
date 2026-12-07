import {
    fadeAnimationWeight,
    setAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

// Length of the hold fade. Its target equals its start, so the weight stays at
// `share` for as long as it runs and at `share` after it ends.
const HOLD_FADE_MS = 1;

/**
 * Sets a group's weight to `share` at once and keeps it there, even if a fade
 * was running on this group. Fades of other groups are not affected.
 *
 * setAnimationWeight alone is not enough: a fade still running on the group
 * would overwrite the weight on the next update. A new fade on the same group
 * replaces the old one, so this starts a fade from `share` to `share`. Its
 * `from` is applied at once, and the fade holds the weight at `share`. Once it
 * ends, nothing else touches the weight, and a later fadeAnimationWeight on the
 * group works as usual.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    // Also validates `share`: throws unless it is finite and within [0, 1].
    setAnimationWeight(group, share);
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: HOLD_FADE_MS });
}
