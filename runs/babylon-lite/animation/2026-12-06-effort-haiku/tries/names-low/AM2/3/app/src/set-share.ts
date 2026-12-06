import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// Groups whose weight is currently pinned by setShareNow, mapped to the pinned value.
const pinned = new WeakMap<AnimationGroup, { value: number }>();

/**
 * Sets a group's share (weight) immediately and keeps it there.
 *
 * While pinned, writes to `group.weight` from anything else (including a
 * library fade running on this group) are ignored, so the share stays at
 * `share` on every frame. Fades of other groups are unaffected.
 *
 * Call `releaseShare(group)` before starting a new library fade on this group
 * so that the fade can write the weight again.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    void manager; // Blending is enabled on the manager elsewhere; nothing to set up here.
    const value = Math.min(1, Math.max(0, share));

    const existing = pinned.get(group);
    if (existing) {
        existing.value = value;
        return;
    }

    const pin = { value };
    pinned.set(group, pin);
    Object.defineProperty(group, "weight", {
        configurable: true,
        enumerable: true,
        get: () => pin.value,
        // Ignore writes (e.g. from a running fade) while pinned.
        set: (_ignored: number) => {},
    });
}

/**
 * Removes the pin set by setShareNow, leaving the group's weight at its
 * current pinned value as an ordinary writable property. Safe to call on a
 * group that is not pinned.
 */
export function releaseShare(group: AnimationGroup): void {
    const pin = pinned.get(group);
    if (!pin) return;
    pinned.delete(group);
    Object.defineProperty(group, "weight", {
        configurable: true,
        enumerable: true,
        writable: true,
        value: pin.value,
    });
}
