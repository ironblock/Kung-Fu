import {
  createPropertyAnimationClip,
  createPropertyAnimationGroup,
  playAnimation,
  stopAnimation,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const UP_SECONDS = 0.2;
const DOWN_SECONDS = 0.2;

/**
 * Returns a function that starts one press pulse on `button`: scale goes from
 * 1 to 1.5 over 0.2 s, then back to 1 over the next 0.2 s, and rests at 1.
 * Each call restarts the pulse from its beginning, even mid-pulse.
 * Nothing is written before the first call.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
  const duration = UP_SECONDS + DOWN_SECONDS;
  const clip = createPropertyAnimationClip("pulse", [
    {
      path: "scale",
      interpolation: "linear",
      keys: [
        { time: 0, value: REST_SCALE },
        { time: UP_SECONDS, value: PEAK_SCALE },
        { time: duration, value: REST_SCALE },
      ],
    },
  ]);

  const group = createPropertyAnimationGroup(manager, button, clip, {
    loop: false,
    fromTime: 0,
    toTime: duration,
  });

  // The group starts playing on creation; stop it so nothing moves until the first press.
  stopAnimation(group);

  return () => {
    // stopAnimation rewinds to fromTime (also after a finished pulse, which
    // otherwise stays at its end); playAnimation then runs the pulse again.
    stopAnimation(group);
    playAnimation(group);
  };
}
