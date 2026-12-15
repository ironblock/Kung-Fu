import { fadeAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Hands the shared properties over from one group to another.
 * `to` starts at weight 0 and `from` at 1 (applied at once), then both are
 * tweened linearly by the same per-update step, so the shares always add up to 1
 * and, from durationMs on, only `to` is shown. A new fade on a group replaces its
 * old one, so a reverse call before the last one ends works. Neither group is
 * played, paused or removed.
 */
export function handOver(manager: AnimationManager, from: AnimationGroup, to: AnimationGroup, durationMs: number): void {
    fadeAnimationWeight(manager, from, { from: 1, to: 0, durationMs });
    fadeAnimationWeight(manager, to, { from: 0, to: 1, durationMs });
}
