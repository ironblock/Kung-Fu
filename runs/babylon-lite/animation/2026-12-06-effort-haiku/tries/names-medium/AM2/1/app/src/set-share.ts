import { setAnimationWeight, fadeAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets a group's share immediately, taking over from any fade in progress.
 *
 * The weight is written right away so the next mixed frame already uses `share`.
 * A zero-length-ish fade to the same value is then started so that the in-flight
 * fade for this group is replaced by one that ends at `share`.
 * ASSUMPTION (unverified): starting a new fade on a group supersedes its previous fade.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    setAnimationWeight(group, share);
    fadeAnimationWeight(manager, group, { to: share, from: share, durationMs: 1 });
}
