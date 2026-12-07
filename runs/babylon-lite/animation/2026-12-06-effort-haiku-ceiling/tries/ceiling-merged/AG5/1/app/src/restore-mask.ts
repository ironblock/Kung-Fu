import {
    AnimationGroupMaskMode,
    createAnimationGroupMask,
    type AnimationGroup,
    type AnimationGroupMask,
} from "@babylonjs/lite";

/**
 * Applies a mask that was saved with the user's settings (and read back from
 * JSON as a plain object) to one of the model's glTF clips.
 *
 * The saved object is never handed to the library as it is. Babylon Lite only
 * notices a mask change when it sees a new `names` array, a different length,
 * or a different `mode` / `disabled`; an in-place edit of `names` at the same
 * length is missed. So every call builds a new mask with its own copy of the
 * names. That way each restore is always picked up, even if the caller reuses
 * and edits the same settings object, and two clips restored from one saved
 * object never share an array.
 *
 * Masked-out nodes are put back to their rest pose by the library on every
 * tick, so nothing else is needed for them.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    const names = Array.isArray(saved.names) ? [...saved.names] : [];
    const mode =
        saved.mode === AnimationGroupMaskMode.Exclude
            ? AnimationGroupMaskMode.Exclude
            : AnimationGroupMaskMode.Include;

    const mask = createAnimationGroupMask(names, mode);
    mask.disabled = saved.disabled === true;
    group.mask = mask;
}
