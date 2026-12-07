import {
  addAnimationGroup,
  createAnimationManager,
  startAnimationManager,
  stopAnimationManager,
  type AnimationGroup,
  type AnimationManager,
} from "@babylonjs/lite";

// One private manager per group, created on the first freeze and reused after.
// While a group is held by a manager, the scene's frame loop no longer advances
// it (see animation-notes.md, note 28), and the manager only writes node
// transforms when it is updated.
const managers = new WeakMap<AnimationGroup, AnimationManager>();

// The latest freeze token per group. A resume closure acts only if its token is
// still the current one, so a stale resume cannot restart a newer freeze.
const activeFreeze = new WeakMap<AnimationGroup, object>();

function getOrCreateManager(group: AnimationGroup): AnimationManager {
  let manager = managers.get(group);
  if (!manager) {
    manager = createAnimationManager();
    addAnimationGroup(manager, group);
    managers.set(group, manager);
  }
  return manager;
}

/**
 * Freezes a playing glTF animation group at its current time so that node
 * transforms set by the caller are not overwritten. Returns `resume`, which
 * continues the clip from the frozen time at its own speed.
 *
 * Pausing the group alone is not enough: a paused glTF group still writes its
 * pose on every update, so the group is taken out of the frame loop instead.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
  const manager = getOrCreateManager(group);
  if (manager.running) {
    stopAnimationManager(manager);
  }

  const token = {};
  activeFreeze.set(group, token);

  return () => {
    if (activeFreeze.get(group) !== token) {
      return; // already resumed, or frozen again since
    }
    activeFreeze.delete(group);
    if (!manager.running) {
      startAnimationManager(manager);
    }
  };
}
