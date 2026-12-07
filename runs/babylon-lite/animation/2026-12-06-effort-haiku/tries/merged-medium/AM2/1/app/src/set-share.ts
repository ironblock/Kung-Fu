import {
    fadeAnimationWeight,
    setAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

// Length of the replacement fade. It runs from `share` to `share`, so it keeps
// the weight at `share` until it ends. It exists only to replace any fade that
// is under way on this group.
const HOLD_FADE_MS = 1;

export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    // Validates `share` (throws unless finite and within [0, 1]) and sets the weight now,
    // so the next frame is mixed with it.
    setAnimationWeight(group, share);
    // A new fade on the same group replaces the old one, so an earlier fade cannot
    // move the weight away from `share` on later frames. Fades of other groups are untouched.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: HOLD_FADE_MS });
}
