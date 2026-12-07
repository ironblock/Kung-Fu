import { setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// Groups whose weight is pinned to a share. While a group is pinned, writes to
// its `weight` (including those made by an in-progress library fade) are ignored,
// so the group stays at the pinned share on every frame. Other groups are untouched.
const pinnedShares = new WeakMap<AnimationGroup, number>();

/**
 * Sets the group's weight to `share` immediately and keeps it there, cancelling
 * any fade that is currently driving this group's weight. Other groups' fades continue.
 * Call `releaseShare(group)` before fading this group again with the library's fade.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!(share >= 0 && share <= 1)) {
        throw new RangeError(`share must be between 0 and 1, got ${share}`);
    }

    if (!pinnedShares.has(group)) {
        Object.defineProperty(group, "weight", {
            configurable: true,
            enumerable: true,
            get: () => pinnedShares.get(group) ?? share,
            // Ignore writes (e.g. from a running fade) while pinned.
            set: () => {},
        });
    }
    pinnedShares.set(group, share);
    setAnimationWeight(group, share);
}

/**
 * Removes the pin set by `setShareNow` so the group's weight behaves normally again.
 * The weight keeps its last pinned value until something else writes it.
 */
export function releaseShare(group: AnimationGroup): void {
    const share = pinnedShares.get(group);
    if (share === undefined) return;
    pinnedShares.delete(group);
    delete (group as unknown as { weight?: number }).weight;
    group.weight = share;
}
