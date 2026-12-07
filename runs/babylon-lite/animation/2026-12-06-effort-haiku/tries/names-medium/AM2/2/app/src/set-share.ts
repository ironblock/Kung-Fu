import { setAnimationWeight } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

// A group whose weight is pinned by setShareNow. While pinned, writes to
// group.weight (for example from a library fade still running for this group)
// are ignored, so the value set here is what the mixer sees on every frame.
interface Pin {
    value: number;
    original: PropertyDescriptor | undefined;
}

const pins = new WeakMap<AnimationGroup, Pin>();

function pin(group: AnimationGroup, share: number): void {
    const existing = pins.get(group);
    if (existing) {
        existing.value = share;
        return;
    }
    const entry: Pin = {
        value: share,
        original: Object.getOwnPropertyDescriptor(group, "weight"),
    };
    pins.set(group, entry);
    Object.defineProperty(group, "weight", {
        configurable: true,
        enumerable: true,
        get: () => entry.value,
        set: () => {
            // Ignored while pinned: only setShareNow changes this weight.
        },
    });
}

/**
 * Removes the pin set by setShareNow, so that the library's fade can drive
 * group.weight again. Call this before fading the group with fadeAnimationWeight
 * or crossFadeAnimationGroups if the group was pinned. No-op if it is not pinned.
 */
export function releaseShare(group: AnimationGroup): void {
    const entry = pins.get(group);
    if (!entry) {
        return;
    }
    pins.delete(group);
    if (entry.original) {
        const descriptor: PropertyDescriptor = { ...entry.original };
        if ("value" in descriptor) {
            descriptor.value = entry.value;
        }
        Object.defineProperty(group, "weight", descriptor);
    } else {
        delete (group as { weight?: number }).weight;
        group.weight = entry.value;
    }
}

/**
 * Sets a group's weight to `share` immediately and keeps it there until
 * releaseShare(group) is called. Other groups' fades on the same manager are
 * not affected.
 */
export function setShareNow(manager: AnimationManager, group: AnimationGroup, share: number): void {
    if (!Number.isFinite(share) || share < 0 || share > 1) {
        throw new RangeError(`share must be between 0 and 1, got ${share}`);
    }
    pin(group, share);
    setAnimationWeight(group, share);
}
