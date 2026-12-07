import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  playAnimation,
  stopAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.2;
const FALL_SECONDS = 0.2;

/**
 * Returns a function that starts one scale pulse on `button` each time it is called:
 * scale goes 1 -> 1.5 over 0.2 s, then 1.5 -> 1 over the next 0.2 s, and rests at 1.
 * A call during a pulse restarts it from the beginning.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
  const clip = createPropertyAnimationClip("pulse", [
    {
      path: "scale",
      interpolation: "linear",
      keys: [
        { time: 0, value: 1 },
        { time: RISE_SECONDS, value: 1.5 },
        { time: RISE_SECONDS + FALL_SECONDS, value: 1 },
      ],
    },
  ]);

  // Created lazily so nothing is attached to or driven on the manager before the first press.
  // createPropertyAnimationGroup attaches the group and starts it playing from fromTime.
  let group: AnimationGroup | undefined;

  return () => {
    if (group === undefined) {
      group = createPropertyAnimationGroup(manager, button, clip, {
        loop: false,
        fromTime: 0,
        toTime: RISE_SECONDS + FALL_SECONDS,
      });
      return;
    }
    // Rewind to the start (even mid-pulse or after the pulse finished), then play again.
    stopAnimation(group);
    playAnimation(group);
  };
}
