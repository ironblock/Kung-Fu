import { pauseAnimation, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

/**
 * Freezes a playing clip at its current moment so that node transforms set by
 * our code are not overwritten by the animation. Returns `resume`, which plays
 * the clip on from the frozen moment at its own speedRatio.
 *
 * Note: the library's notes say a paused glTF group still writes its pose on
 * every update, so pausing alone is not enough. Stopping the writes here
 * relies on `group._evaluate`, which is inferred from the type declarations
 * only and has not been verified against the runtime.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
  const originalEvaluate = group._evaluate;

  // Stops time from advancing; currentTime and speedRatio are kept.
  pauseAnimation(group);
  // Stops the per-frame pose writes while frozen.
  group._evaluate = () => {};

  let resumed = false;
  return function resume(): void {
    if (resumed) {
      return;
    }
    resumed = true;

    if (originalEvaluate === undefined) {
      delete group._evaluate;
    } else {
      group._evaluate = originalEvaluate;
    }
    playAnimation(group);
  };
}
