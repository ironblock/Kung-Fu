import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    // Assign a new mask object with its own names array. The library does not
    // pick up in-place edits to mask.names at the same length, but it does pick up
    // a new names array, a change of mode or disabled, and so on.
    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
