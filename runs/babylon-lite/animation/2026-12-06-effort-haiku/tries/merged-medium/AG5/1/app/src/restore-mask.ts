import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask to a glTF animation group.
 *
 * A new mask object with a new names array is assigned every time. The
 * library does not notice in-place edits of mask.names at the same length,
 * so mutating the old object would leave a stale mask in effect.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
