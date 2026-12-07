import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

type MaskMode = AnimationGroupMask["mode"];

/**
 * Validates a plain object (e.g. parsed from saved JSON) and returns a fresh
 * AnimationGroupMask that does not share arrays with the input.
 * Mode values follow AnimationGroupMaskMode: 0 = Include, 1 = Exclude.
 */
function toMask(saved: AnimationGroupMask): AnimationGroupMask {
    if (saved === null || typeof saved !== "object") {
        throw new TypeError("restoreMask: saved mask must be an object");
    }
    const { mode, names, disabled } = saved as unknown as Record<string, unknown>;
    if (mode !== 0 && mode !== 1) {
        throw new TypeError("restoreMask: mode must be 0 (Include) or 1 (Exclude)");
    }
    if (!Array.isArray(names) || !names.every((n) => typeof n === "string")) {
        throw new TypeError("restoreMask: names must be an array of strings");
    }
    if (typeof disabled !== "boolean") {
        throw new TypeError("restoreMask: disabled must be a boolean");
    }
    return {
        mode: mode as MaskMode,
        names: [...(names as string[])],
        disabled,
    };
}

/**
 * Applies a saved mask to a glTF clip. A disabled mask is applied as "no mask",
 * so every node in the clip moves.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    const mask = toMask(saved);
    group.mask = mask.disabled ? undefined : mask;
}
