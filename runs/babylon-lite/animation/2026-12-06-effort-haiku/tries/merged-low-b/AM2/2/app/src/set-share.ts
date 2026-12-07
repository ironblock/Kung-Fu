import { fadeAnimationWeight, setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets a group's blend share immediately and cancels any fade under way on it.
 *
 * - setAnimationWeight validates the range (throws outside [0, 1]) and sets the weight now.
 * - A zero-length fade to the same value replaces any running fade on this group
 *   (a new fade on the same group replaces the old one). Its `from` is applied at once,
 *   and its single step on the next update lands on `share`, so the weight stays put.
 *   Later fades of this group work as usual, since this one is finished.
 * - Fades of other groups are untouched.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    setAnimationWeight(group, share);
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 0 });
}
