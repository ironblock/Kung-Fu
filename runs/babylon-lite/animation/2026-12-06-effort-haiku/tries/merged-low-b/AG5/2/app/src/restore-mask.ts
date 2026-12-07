import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask to a glTF animation group.
 *
 * A new mask object with a new names array is always installed. The library
 * does not notice an in-place edit of mask.names at the same length, so
 * mutating the existing mask would leave the previous restriction in force.
 * Copying the saved values also keeps the group from sharing the caller's
 * object, which may be reused for another clip.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
  group.mask = {
    mode: saved.mode,
    names: [...saved.names],
    disabled: saved.disabled,
  };
}
