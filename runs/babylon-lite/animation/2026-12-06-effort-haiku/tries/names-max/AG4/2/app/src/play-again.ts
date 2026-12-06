import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Plays a one-shot (non-looping) clip again from its first frame, at its own speed.
 *
 * Property clips (ticked by their AnimationManager) and glTF clips (ticked by the
 * scene) go through the same two calls. speedRatio, loopAnimation and weight are
 * left as they are. The group is never re-created or added to a manager again,
 * so pressing the button repeatedly does not stack copies of it.
 */
export function playAgain(group: AnimationGroup): void {
  // Seek to frame 0 first so the clip starts at its beginning, not where it stopped.
  goToFrame(group, 0);
  playAnimation(group);
}
