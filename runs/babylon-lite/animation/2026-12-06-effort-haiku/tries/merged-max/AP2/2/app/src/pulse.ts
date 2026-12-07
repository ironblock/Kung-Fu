import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  goToFrame,
  playAnimation,
  stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Returns a function that starts one scale pulse on `button` each time it is called.
 * A pulse takes scale 1 -> 1.5 over 0.2 s, then 1.5 -> 1 over the next 0.2 s, and the
 * button rests at 1. A call during a running pulse restarts it from the beginning.
 * The pulse advances on `manager`, which the caller updates every frame.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
  // Key times are in seconds. Linear interpolation gives a steady rate.
  const clip = createPropertyAnimationClip("pulse", [
    {
      path: "scale",
      interpolation: "linear",
      keys: [
        { time: 0, value: 1 },
        { time: 0.2, value: 1.5 },
        { time: 0.4, value: 1 },
      ],
    },
  ]);

  // loop: false ends the pulse at its last key, leaving the scale at 1.
  const group = createPropertyAnimationGroup(manager, button, clip, { loop: false });

  // createPropertyAnimationGroup starts the group playing. Stop it so nothing moves before the first press.
  stopAnimation(group);

  return () => {
    // stopAnimation rewinds the group even after a finished pulse, and goToFrame(0) writes
    // the start value now. playAnimation alone would leave a finished group at its end.
    stopAnimation(group);
    goToFrame(group, 0);
    playAnimation(group);
  };
}
