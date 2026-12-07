import {
  addAnimationGroup,
  getAnimationGroupOwner,
  getAnimationGroups,
  goToFrame,
  playAnimation,
  stopAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Plays a finished one-shot clip again: from its first frame, at its own speed,
 * until it reaches its end once more.
 *
 * Property clips are driven by the AnimationManager that owns them, which the app
 * updates every frame. glTF clips have no owner here; the scene plays them as it renders.
 */
export function playAgain(group: AnimationGroup): void {
  const speedRatio = group.speedRatio; // the clip's own speed
  const owner = getAnimationGroupOwner(group); // undefined when no manager owns the clip

  stopAnimation(group); // clear the finished state; playAnimation() below starts it again

  // The manager may have dropped the group when it ended. Add it back, but never a second time.
  if (owner && !getAnimationGroups(owner).includes(group)) {
    addAnimationGroup(owner, group);
  }

  goToFrame(group, 0, owner?.engine); // first frame
  group.speedRatio = speedRatio; // keep the clip's own speed
  playAnimation(group);
}
