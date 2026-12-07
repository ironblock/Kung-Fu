import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Sets the clip's mask to a copy of `saved`, replacing any mask it had.
 *
 * A new mask object with a new `names` array is assigned, not edited in
 * place: a glTF group does not notice an in-place change to `names` that
 * keeps the same length. Copying also stops the saved object and other
 * clips' masks from sharing state.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
