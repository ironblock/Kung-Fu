import {
    AnimationGroupMaskMode,
    createAnimationGroupMask,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask (plain JSON object) to an animation group.
 *
 * The saved object is copied and validated, so the group never holds a
 * reference to the caller's data. Replacing `group.mask` replaces any mask
 * set by an earlier call, so restoring again on the same clip is safe.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    const mode = saved.mode as unknown;
    if (mode !== AnimationGroupMaskMode.Include && mode !== AnimationGroupMaskMode.Exclude) {
        throw new Error(`restoreMask: invalid mask mode ${String(mode)}`);
    }
    if (!Array.isArray(saved.names) || saved.names.some((n) => typeof n !== "string")) {
        throw new Error("restoreMask: mask names must be an array of strings");
    }
    if (typeof saved.disabled !== "boolean") {
        throw new Error("restoreMask: mask disabled must be a boolean");
    }

    const mask = createAnimationGroupMask([...saved.names], mode as AnimationGroupMaskMode);
    mask.disabled = saved.disabled;
    group.mask = mask;
}
