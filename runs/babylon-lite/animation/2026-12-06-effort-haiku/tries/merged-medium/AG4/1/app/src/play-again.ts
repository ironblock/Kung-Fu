import { playAnimation, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Replays a non-looping one-shot clip from its first frame.
 *
 * Works for both property groups (rewinds to fromTime) and glTF groups
 * (rewinds to 0). stopAnimation rewinds the group and sets its stopped flag,
 * and only playAnimation clears that flag, so the group runs again from the
 * start at its own speedRatio. Setting isPlaying or currentTime alone would not
 * restart a group that has already ended.
 *
 * Not handled: a negative speedRatio. Such a group plays backward and would
 * stop at its start rather than run to its end.
 */
export function playAgain(group: AnimationGroup): void {
  stopAnimation(group);
  playAnimation(group);
}
