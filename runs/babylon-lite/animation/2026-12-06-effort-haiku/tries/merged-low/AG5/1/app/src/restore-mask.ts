import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask to a glTF clip.
 *
 * The saved value is plain JSON, so it is checked here. The mask is installed
 * as a new object with a new names array. Babylon Lite does not notice an
 * in-place edit of mask.names at the same length (animation notes, item 34),
 * so replacing the object is the reliable way to change the mask.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    // AnimationGroupMaskMode is numeric: Include = 0, Exclude = 1.
    if (saved.mode !== 0 && saved.mode !== 1) {
        throw new Error(`Invalid animation mask mode: ${String(saved.mode)}`);
    }
    if (!Array.isArray(saved.names) || saved.names.some((name) => typeof name !== "string")) {
        throw new Error("Invalid animation mask: names must be an array of strings");
    }

    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled === true,
    };
}
