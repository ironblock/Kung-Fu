import { fadeAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Sets a group's weight (share) immediately and keeps it there.
 *
 * Any fade running on this group is replaced: a new fade on the same group
 * supersedes the old one (per the library notes). The replacement fade goes
 * from `share` to `share`, so every later update leaves the weight at `share`.
 * Fades on other groups are not affected, and a later fade on this group
 * works as usual because it replaces this one.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!Number.isFinite(share) || share < 0 || share > 1) {
        throw new RangeError(`share must be a finite number in [0, 1], got ${share}`);
    }
    // Take effect right away, before the next update mixes the group.
    group.weight = share;
    // Replace any running fade on this group with a no-op fade held at `share`.
    fadeAnimationWeight(manager, group, { from: share, to: share, durationMs: 1 });
}
