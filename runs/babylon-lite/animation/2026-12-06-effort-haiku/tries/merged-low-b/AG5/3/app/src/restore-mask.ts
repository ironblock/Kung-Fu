import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Restores a saved node mask onto a glTF animation group.
 *
 * A new mask object with a new names array is assigned on every call. Babylon Lite
 * does not pick up in-place edits of mask.names at the same length, so replacing
 * the object is what makes a later restore take effect on the group.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    const mask: AnimationGroupMask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
    group.mask = mask;
}
