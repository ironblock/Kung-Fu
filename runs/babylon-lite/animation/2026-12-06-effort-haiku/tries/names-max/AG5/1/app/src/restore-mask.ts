import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Replaces the group's mask with a copy of `saved`.
 *
 * Restoring replaces the previous mask rather than merging with it. The names
 * array is copied, so later changes to the caller's settings object do not
 * reach the group.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
