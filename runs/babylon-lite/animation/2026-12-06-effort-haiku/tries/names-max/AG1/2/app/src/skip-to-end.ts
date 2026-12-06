import { goToFrame, pauseAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// Frame rate to assume when the group does not report one.
const FALLBACK_FRAME_RATE = 60;

/**
 * Jumps a playing clip to its end and holds the final pose.
 * The group is left paused, with currentTime equal to duration.
 */
export function skipToEnd(group: AnimationGroup): void {
  // Stop the clip first, so no tick moves it on from the end.
  pauseAnimation(group);

  // Seek with looping off, so the end is not wrapped back to the first keyframes.
  // The flag is restored afterwards.
  const wasLooping = group.loopAnimation;
  group.loopAnimation = false;
  try {
    const frameRate = group.frameRate ?? FALLBACK_FRAME_RATE;
    goToFrame(group, group.duration * frameRate);
  } finally {
    group.loopAnimation = wasLooping;
  }

  // Set the time exactly, so the progress bar reads 100%.
  group.currentTime = group.duration;
}
