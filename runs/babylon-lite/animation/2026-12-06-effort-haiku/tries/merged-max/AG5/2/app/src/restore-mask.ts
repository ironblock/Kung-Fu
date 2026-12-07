import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a mask saved as JSON to a glTF clip, so the clip moves only the nodes
 * the mask lets through. Masked-out nodes that have a scene target are held at
 * their rest pose by the library on every tick (animation-notes.md, note 33).
 *
 * The library does not pick up an in-place edit of `mask.names` when the length
 * is unchanged (animation-notes.md, note 34), so this always installs a new mask
 * object with its own names array. The saved object is copied rather than shared,
 * so later edits to it do not reach the clip, and a restore on one clip never
 * touches another clip's mask.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    // The saved value came from storage, so check it at runtime even though the type
    // says it is valid. The checks run before the group is touched, so a bad save
    // leaves the current mask in place.
    const mode: unknown = saved.mode;
    if (mode !== 0 && mode !== 1) {
        throw new TypeError(`Saved mask mode must be 0 (include) or 1 (exclude), got ${String(mode)}`);
    }
    if (!Array.isArray(saved.names) || !saved.names.every((name) => typeof name === "string")) {
        throw new TypeError("Saved mask names must be an array of strings");
    }
    if (typeof saved.disabled !== "boolean") {
        throw new TypeError("Saved mask disabled flag must be a boolean");
    }

    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled,
    };
}
