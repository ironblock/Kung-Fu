import {
    fadeAnimationWeight,
    setAnimationWeight,
    type AnimationGroup,
    type AnimationManager,
} from "@babylonjs/lite";

/**
 * Sets a group's weight (its share in the weighted blend) at once.
 *
 * A fade already running on the group would overwrite the weight on the next
 * update, so this also starts a fade that replaces it. That fade runs from
 * `share` to `share`, so it holds the weight at `share` on every frame. Once
 * it finishes, the group is left alone and a later library fade works as usual.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    // Applies the value immediately and validates it (throws unless finite and within [0, 1]).
    setAnimationWeight(group, share);

    // Replaces any fade in progress on this group. A 1 ms duration avoids a
    // zero-length fade; from and to are both `share`, so the weight stays put.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 1 });
}
