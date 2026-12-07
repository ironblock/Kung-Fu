import {
  addAnimationTask,
  createAnimationTask,
  fadeAnimationWeight,
  removeAnimationTask,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// The most recent hand-over involving each group. A pending hand-over whose
// groups have since been claimed by a newer call does nothing when its turn comes.
const latestHandOver = new WeakMap<AnimationGroup, object>();

/**
 * Passes the animated object from `from` to `to` over `durationMs`.
 *
 * Requires weighted property blending to be enabled on `manager` already.
 * The frame right after the call shows `from` alone. From there the share of
 * `to` grows linearly with frame time, reaching `to` alone after `durationMs`.
 * The two shares always sum to 1. Both groups keep playing and stay on the manager.
 */
export function handOver(
  manager: AnimationManager,
  from: AnimationGroup,
  to: AnimationGroup,
  durationMs: number,
): void {
  if (from === to) {
    throw new RangeError("handOver: from and to must be different groups");
  }
  if (!(Number.isFinite(durationMs) && durationMs > 0)) {
    throw new RangeError("handOver: durationMs must be a positive finite number");
  }

  const token = {};
  latestHandOver.set(from, token);
  latestHandOver.set(to, token);

  // Set the shares to "from alone" now, using zero-step fades. Each one replaces
  // any fade still running on its group, so the next frame holds exactly this state.
  fadeAnimationWeight(manager, from, { from: 1, to: 1, durationMs });
  fadeAnimationWeight(manager, to, { from: 0, to: 0, durationMs });

  // A fade steps before the groups are evaluated on the update that runs it. Starting
  // the real ramp inside a one-shot task that runs after frame 1 keeps frame 1 at
  // "from alone" even when the frame is very short, and the ramp then runs from frame 1 on.
  const start = createAnimationTask((m, _deltaMs, self) => {
    removeAnimationTask(m, self);
    if (latestHandOver.get(from) !== token || latestHandOver.get(to) !== token) {
      return;
    }
    fadeAnimationWeight(m, from, { from: 1, to: 0, durationMs });
    fadeAnimationWeight(m, to, { from: 0, to: 1, durationMs });
  });
  addAnimationTask(manager, start);
}
