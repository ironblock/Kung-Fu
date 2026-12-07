import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Restores a saved animation group mask onto a glTF clip.
 *
 * The saved value is plain JSON, so it is copied field by field into a fresh
 * AnimationGroupMask. This replaces any mask the clip had before (no merging),
 * and avoids sharing the names array with the caller's object.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
  group.mask = {
    mode: saved.mode,
    names: [...saved.names],
    disabled: saved.disabled,
  };
}
