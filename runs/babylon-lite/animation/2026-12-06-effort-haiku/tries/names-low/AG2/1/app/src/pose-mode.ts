import { pauseAnimation, playAnimation } from "@babylonjs/lite";
import type { AnimationGroup } from "@babylonjs/lite";

type GroupMask = NonNullable<AnimationGroup["mask"]>;

// AnimationGroupMaskMode.Exclude === 1 (animation-group-mask.d.ts).
// Written as a literal in case the enum is not exported from the package root.
const MASK_MODE_EXCLUDE = 1 as GroupMask["mode"];

/**
 * Freezes a playing animation group at its current moment so that node transforms
 * set by user code are not overwritten while frames keep rendering.
 *
 * Returns `resume`, which continues the clip from the frozen moment at its own
 * speedRatio and lets it drive the nodes again.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
    const frozenTime = group.currentTime;
    const previousMask = group.mask;

    pauseAnimation(group);

    // Exclude every named target this group drives, so the clip cannot write node
    // transforms while frozen.
    const names = Array.from(
        new Set(
            group.targetedAnimations
                .map((t) => t.targetName)
                .filter((n): n is string => typeof n === "string"),
        ),
    );
    group.mask = { mode: MASK_MODE_EXCLUDE, names, disabled: false };

    let resumed = false;
    return function resume(): void {
        if (resumed) return;
        resumed = true;

        group.mask = previousMask;
        group.currentTime = frozenTime;
        playAnimation(group);
    };
}
