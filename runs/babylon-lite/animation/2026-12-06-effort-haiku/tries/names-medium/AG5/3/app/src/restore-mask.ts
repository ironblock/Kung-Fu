import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask (read back from JSON as a plain object) to an animation group.
 *
 * The saved object is validated and copied, so later changes to `saved` do not
 * affect the group, and the group never holds a reference to the caller's object.
 * Calling this again on the same group replaces the previous mask.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    if (saved === null || typeof saved !== "object") {
        throw new TypeError("restoreMask: saved mask must be an object");
    }
    if (saved.mode !== 0 && saved.mode !== 1) {
        throw new RangeError(`restoreMask: invalid mask mode ${String(saved.mode)}`);
    }
    if (!Array.isArray(saved.names) || saved.names.some((n) => typeof n !== "string")) {
        throw new TypeError("restoreMask: mask names must be an array of strings");
    }
    if (typeof saved.disabled !== "boolean") {
        throw new TypeError("restoreMask: mask disabled flag must be a boolean");
    }

    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
