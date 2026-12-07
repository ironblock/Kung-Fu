import { goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a clip to `frame`, counted in the clip's own frame rate, and keeps it
 * playing from that point if it was playing. speedRatio and loopAnimation are
 * not changed, so a looping clip keeps looping and a play-once clip keeps
 * playing once.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  if (!Number.isFinite(frame)) {
    throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
  }

  const wasPlaying = group.isPlaying;

  // goToFrame converts the frame to seconds with the group's frame rate and
  // writes the value immediately, but it also pauses the group. Resume it
  // afterwards, and only if it was playing before the jump.
  goToFrame(group, frame);
  if (wasPlaying) {
    playAnimation(group);
  }
}
