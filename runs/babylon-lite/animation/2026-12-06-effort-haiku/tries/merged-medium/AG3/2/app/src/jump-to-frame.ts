import { playAnimation, type AnimationGroup } from "@babylonjs/lite";

// Matches the default the library uses when a group has no frame rate.
const DEFAULT_FRAME_RATE = 60;

/**
 * Moves a clip to `frame` (in the clip's own frame rate) and keeps it playing
 * from there at its current speedRatio.
 *
 * - Looping clips wrap the target time into [0, duration).
 * - Non-looping clips clamp it to [0, duration]; a clamped clip then ends on
 *   the next update, as it would have if it had reached the end normally.
 *
 * The time is written to currentTime, so the new pose is applied on the next
 * update (the next scene frame). playAnimation is called afterwards so that a
 * group which has already reached its end replays from the new time.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  if (!Number.isFinite(frame)) {
    throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
  }

  const frameRate = group.frameRate ?? DEFAULT_FRAME_RATE;
  if (!(frameRate > 0) || !Number.isFinite(frameRate)) {
    throw new RangeError(`jumpToFrame: invalid frame rate ${frameRate}`);
  }

  let time = frame / frameRate;
  const duration = group.duration;

  if (duration > 0) {
    if (group.loopAnimation) {
      time = ((time % duration) + duration) % duration;
    } else {
      time = Math.min(Math.max(time, 0), duration);
    }
  } else {
    time = Math.max(time, 0);
  }

  group.currentTime = time;
  playAnimation(group);
}
