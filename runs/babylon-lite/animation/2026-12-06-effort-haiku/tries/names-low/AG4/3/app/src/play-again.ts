import type { AnimationGroup } from "@babylonjs/lite";
import { goToFrame, playAnimation } from "@babylonjs/lite";

/**
 * Restarts a finished one-shot animation group from its first frame.
 * Works for both property clips (driven by an AnimationManager) and glTF clips
 * (driven by the scene's render loop). The group's own speedRatio is kept.
 */
export function playAgain(group: AnimationGroup): void {
  const speedRatio = group.speedRatio;

  // Rewind to the first frame before starting playback again.
  goToFrame(group, 0);

  // Make sure the group's own speed is in effect for the new run.
  group.speedRatio = speedRatio;

  // It was a one-shot; keep it non-looping so it runs to its end once more.
  group.loopAnimation = false;

  playAnimation(group);
}
