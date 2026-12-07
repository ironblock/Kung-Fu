import {
  addAnimationGroup,
  createAnimationManager,
  removeAnimationGroup,
  type AnimationGroup,
  type AnimationManager,
} from "@babylonjs/lite";

// Resume functions for groups that are currently frozen. A second call to
// freezeForPosing on the same group returns the same resume function.
const activeFreezes = new WeakMap<AnimationGroup, () => void>();

/**
 * Freezes a playing animation group at its current moment so that node
 * transforms set by hand are not overwritten while frames keep rendering.
 *
 * Pausing is not enough on its own: a glTF group writes its pose on every
 * update, paused or not. Instead, the group is moved into a private manager
 * that is never updated or started. The scene skips groups that a manager
 * holds, so nothing advances the group's time or writes its pose.
 *
 * The returned `resume` moves the group back to where it was. It then
 * continues from the frozen currentTime at its own speedRatio.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
  const existing = activeFreezes.get(group);
  if (existing) {
    return existing;
  }

  // If some manager of ours already drives the group, detach it and
  // remember the manager so that resume can attach it again.
  const priorOwner: AnimationManager | undefined = group._animationManager;
  if (priorOwner) {
    removeAnimationGroup(priorOwner, group);
  }

  // Never updated, never started: while the group is held here it is inert.
  const freezeManager = createAnimationManager();
  addAnimationGroup(freezeManager, group);

  let resumed = false;
  const resume = (): void => {
    if (resumed) {
      return;
    }
    resumed = true;
    activeFreezes.delete(group);

    removeAnimationGroup(freezeManager, group);
    if (priorOwner) {
      // Re-attaching moves the group to the end of the owner's list, so the
      // update order of its sibling groups may change.
      addAnimationGroup(priorOwner, group);
    }
    // Without a prior owner, the scene drives the group again on its own.
  };

  activeFreezes.set(group, resume);
  return resume;
}
