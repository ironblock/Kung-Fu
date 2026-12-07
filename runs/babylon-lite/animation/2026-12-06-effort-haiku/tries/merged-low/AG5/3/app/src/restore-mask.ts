import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

// Applies a saved mask to a glTF animation group.
// A glTF group reads `group.mask` on each update, and it only notices a
// new names array, a push, or a change to mode/disabled. So we always
// assign a fresh mask object with a fresh names array, which also keeps
// later edits to the saved object from reaching the group.
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
