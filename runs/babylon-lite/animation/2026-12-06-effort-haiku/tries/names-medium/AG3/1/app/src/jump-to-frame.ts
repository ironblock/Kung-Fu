import { goToFrame, type AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a playing animation group to `frame` (counted in the clip's own frame rate)
 * and lets it keep playing from there.
 *
 * `goToFrame` positions the group. Playback state (playing flag, loop flag and
 * speed ratio) is captured beforehand and restored afterwards, so the jump does not
 * stop the clip, change whether it loops, or change its speed.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  const wasPlaying = group.isPlaying;
  const wasLooping = group.loopAnimation;
  const speedRatio = group.speedRatio;

  goToFrame(group, frame);

  group.isPlaying = wasPlaying;
  group.loopAnimation = wasLooping;
  group.speedRatio = speedRatio;
}
