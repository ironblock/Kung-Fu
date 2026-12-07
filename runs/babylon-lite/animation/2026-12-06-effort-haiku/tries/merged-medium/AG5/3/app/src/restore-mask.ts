import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask (plain JSON object) to a glTF animation group.
 *
 * A new mask object with a new `names` array is assigned every time. A glTF
 * group does not notice an in-place edit of `names` at the same length, so
 * replacing the object is what makes repeated restores take effect. Copying
 * the array also keeps later changes to the caller's object from reaching the
 * group.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled === true,
    };
}
