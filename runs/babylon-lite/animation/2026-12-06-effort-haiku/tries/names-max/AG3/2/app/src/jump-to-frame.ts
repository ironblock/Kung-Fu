import { goToFrame } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Moves a playing clip to `frame`, counted in the clip's own frame rate, so
 * that it carries on from that frame at its own speed and loop setting.
 */
export function jumpToFrame(group: AnimationGroup, frame: number): void {
  if (!Number.isFinite(frame)) {
    throw new RangeError(`jumpToFrame: frame must be a finite number, got ${frame}`);
  }

  // Seek through goToFrame rather than writing currentTime: the declarations
  // don't say what unit currentTime is in.
  const { isPlaying, speedRatio, loopAnimation } = group;
  goToFrame(group, frame);

  // Put back the settings a jump must not change, in case goToFrame touched them.
  group.isPlaying = isPlaying;
  group.speedRatio = speedRatio;
  group.loopAnimation = loopAnimation;
}
