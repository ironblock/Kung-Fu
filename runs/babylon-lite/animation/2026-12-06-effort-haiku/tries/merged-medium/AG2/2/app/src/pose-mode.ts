import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Freezes a playing glTF animation group at its current moment, so that the
 * position, rotation and scaling our code sets on the model's nodes are kept
 * while the scene keeps rendering.
 *
 * pauseAnimation is deliberately not used: a paused glTF group still writes
 * its pose at currentTime on every update. Removing the group from its manager
 * is not used either, because the scene may then advance it on its own.
 * Masks are not used, because a masked-out node is set to its rest pose.
 *
 * stopAnimation stops the group from writing, but it resets currentTime to the
 * start, so the frozen time is saved first and put back here.
 *
 * Returns resume(), which continues from the frozen moment at the group's own
 * speedRatio (a negative speedRatio plays backward, as before).
 */
export function freezeForPosing(group: AnimationGroup): () => void {
  const frozenAt = group.currentTime;
  const wasPlaying = group.isPlaying;

  stopAnimation(group);
  group.currentTime = frozenAt;

  let resumed = false;

  return () => {
    if (resumed) {
      return;
    }
    resumed = true;

    if (!wasPlaying) {
      // The clip was not playing when frozen, so it stays as it was.
      return;
    }

    group.currentTime = frozenAt;
    playAnimation(group);
  };
}
