import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

// Plays a one-shot (non-looping) group again from its first frame, at its own
// speedRatio, so that it runs to its end once more. Works for property groups
// (driven by an AnimationManager) and glTF groups (driven by the scene).
export function playAgain(group: AnimationGroup): void {
  // A finished group stays at its end: playAnimation alone leaves it there, and
  // isPlaying = true does not restart it. stopAnimation rewinds the group to its
  // start (fromTime for property groups) and marks it stopped; playAnimation
  // clears that and resumes from the start.
  stopAnimation(group);

  // With a negative speedRatio the clip plays backward, so its first frame is the
  // end of the clip. group.duration is the whole clip's length. For a property
  // group made with a narrower toTime this starts past the range, because the
  // group does not expose toTime.
  if (group.speedRatio < 0) {
    group.currentTime = group.duration;
  }

  playAnimation(group);
}
