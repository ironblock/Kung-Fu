import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Freezes a playing animation group at its current moment so that node
 * transforms set by hand are not overwritten by the clip.
 *
 * A paused glTF group still writes its pose at currentTime on every update
 * (see animation-notes.md, item 27), so pauseAnimation alone is not enough.
 * stopAnimation stops the group from taking part in updates, but it resets
 * currentTime to the start, so the time is saved and restored here.
 *
 * Returns `resume`, which continues the clip from the frozen moment at the
 * group's own speedRatio and loop setting.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
  const frozenAt = group.currentTime;

  stopAnimation(group);
  // stopAnimation moves currentTime to the start; put the frozen moment back.
  group.currentTime = frozenAt;

  return function resume(): void {
    group.currentTime = frozenAt;
    playAnimation(group);
  };
}
