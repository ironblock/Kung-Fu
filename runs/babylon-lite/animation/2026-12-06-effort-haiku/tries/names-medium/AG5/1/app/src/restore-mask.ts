import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

// Mirrors AnimationGroupMaskMode: Include = 0, Exclude = 1.
const MODE_INCLUDE = 0;
const MODE_EXCLUDE = 1;

/**
 * Applies a saved mask to a glTF animation group.
 *
 * The saved value comes from user settings JSON, so it is validated here
 * before it is copied onto the group. An invalid mask throws instead of
 * silently moving the wrong nodes. The group keeps its own copy, so later
 * changes to `saved` do not affect it.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    const input: unknown = saved;
    if (typeof input !== "object" || input === null) {
        throw new TypeError("restoreMask: saved mask must be an object");
    }

    const { mode, names, disabled } = input as Record<string, unknown>;

    if (mode !== MODE_INCLUDE && mode !== MODE_EXCLUDE) {
        throw new TypeError(`restoreMask: invalid mode ${String(mode)}`);
    }
    if (!Array.isArray(names) || !names.every((name) => typeof name === "string")) {
        throw new TypeError("restoreMask: names must be an array of strings");
    }
    if (typeof disabled !== "boolean") {
        throw new TypeError("restoreMask: disabled must be a boolean");
    }

    group.mask = {
        mode: mode as AnimationGroupMask["mode"],
        names: [...names] as string[],
        disabled,
    };
}
