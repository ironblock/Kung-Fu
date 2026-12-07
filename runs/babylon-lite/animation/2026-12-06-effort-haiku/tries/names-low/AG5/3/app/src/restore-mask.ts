import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Restores a saved animation mask onto a glTF clip.
 *
 * `saved` is the plain JSON object we persisted with the user's settings. It is
 * validated and copied into a fresh mask, so later edits to the saved object do
 * not leak into the group, and each call fully replaces any mask set earlier.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    if (saved === null || typeof saved !== "object") {
        throw new TypeError("restoreMask: saved mask must be an object");
    }
    const mode = saved.mode as number;
    if (mode !== 0 && mode !== 1) {
        throw new TypeError(`restoreMask: invalid mask mode ${String(saved.mode)}`);
    }
    if (!Array.isArray(saved.names) || !saved.names.every((n) => typeof n === "string")) {
        throw new TypeError("restoreMask: mask names must be an array of strings");
    }
    if (typeof saved.disabled !== "boolean") {
        throw new TypeError("restoreMask: mask disabled flag must be a boolean");
    }

    group.mask = {
        mode: mode as AnimationGroupMask["mode"],
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
