import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

type UnvalidatedMask = {
    mode?: unknown;
    names?: unknown;
    disabled?: unknown;
};

/**
 * Applies a saved mask to a glTF animation group, from the group's next update on.
 *
 * The group does not notice an in-place edit to `names` that keeps the same length,
 * so this assigns a new mask object with its own copy of the names. The copy also
 * keeps the group from sharing arrays with the caller or with other groups.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    group.mask = copyValidMask(saved);
}

function copyValidMask(value: unknown): AnimationGroupMask {
    // The saved object comes back from JSON, so check its shape rather than trusting the type.
    if (typeof value !== "object" || value === null) {
        throw new TypeError("restoreMask: saved mask must be an object");
    }
    const { mode, names, disabled } = value as UnvalidatedMask;
    // AnimationGroupMaskMode: Include = 0, Exclude = 1.
    if (mode !== 0 && mode !== 1) {
        throw new TypeError(`restoreMask: invalid mask mode ${String(mode)}`);
    }
    if (!isStringArray(names)) {
        throw new TypeError("restoreMask: mask names must be an array of strings");
    }
    if (typeof disabled !== "boolean") {
        throw new TypeError("restoreMask: mask disabled must be a boolean");
    }
    return { mode: mode as AnimationGroupMask["mode"], names: [...names], disabled };
}

function isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((item) => typeof item === "string");
}
