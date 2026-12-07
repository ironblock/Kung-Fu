import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask to a glTF animation group.
 *
 * The mask is copied into a new object with a new `names` array. Babylon Lite
 * does not pick up in-place edits to `mask.names` when the length is unchanged,
 * but it does pick up a new array. Copying also keeps the group from sharing the
 * caller's object, so restoring a mask on one clip never changes another clip.
 * Assigning over the old mask replaces it entirely, so no names from a previous
 * mask remain.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
  group.mask = {
    mode: saved.mode,
    names: [...saved.names],
    disabled: saved.disabled,
  };
}
