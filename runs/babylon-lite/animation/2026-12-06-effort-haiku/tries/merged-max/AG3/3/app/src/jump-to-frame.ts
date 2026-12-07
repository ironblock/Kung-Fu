import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a clip to `frame`, counted in the clip's own frame rate, and keeps it
 * playing from there at its speedRatio and with its loop setting. A clip that
 * was paused stays paused.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  // goToFrame pauses the group, so read the play state before calling it.
  const wasPlaying = group.isPlaying;
  goToFrame(group, frame);
  if (wasPlaying) {
    playAnimation(group);
  }
}
