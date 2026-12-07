import { pauseAnimation, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Jumps a clip to its final pose and holds it there.
 *
 * The clip is left paused at `duration`, so the progress bar reads 100% and the
 * model keeps showing the last keyframes while frames render. Passing through
 * playAnimation first clears a stop left by stopAnimation, so the pause is
 * applied to a live group. Neither step advances time, because no update runs
 * between them.
 *
 * goToFrame is not used: on a looping group it wraps the end frame back to 0.
 */
export function skipToEnd(group: AnimationGroup): void {
  group.currentTime = group.duration;
  playAnimation(group);
  pauseAnimation(group);
}
