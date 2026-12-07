import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

/**
 * Applies a saved mask to a glTF animation group.
 *
 * The library only notices a mask change when `group.mask` is assigned a new
 * object whose `names` is a new array (in-place edits of the same-length array
 * are not picked up). So we always build a fresh mask with a copied name list.
 * Nodes masked out keep their rest pose on each tick; the scene renders them
 * from the group's mask on the next frame.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    group.mask = {
        mode: saved.mode,
        names: [...saved.names],
        disabled: saved.disabled === true,
    };
}
