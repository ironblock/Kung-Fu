import {
    addAnimationGroup,
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    getAnimationGroupOwner,
    playAnimation,
    updateAnimationManager,
} from "@babylonjs/lite";
import type { AnimationGroup, EngineContext, PropertyAnimationClip } from "@babylonjs/lite";

export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // One manager for both the character's skeletal clips and the HUD's property clips,
    // so the library mixes them together with weights.
    const manager = createAnimationManager({ engine });

    // Enable the library's weighted blending for both kinds of clips before adding any groups.
    enableAnimationBlending(manager);
    enablePropertyAnimationBlending(manager);

    // The character's groups are not on any manager yet.
    addAnimationGroups(manager, character);

    const hudGroups: AnimationGroup[] = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(manager, hud, clip, { loop: true });
        group.loopAnimation = true;
        // Only add the group if creating it did not already attach it to the manager.
        if (getAnimationGroupOwner(group) !== manager) {
            addAnimationGroup(manager, group);
        }
        playAnimation(group);
        return group;
    });

    return {
        hudGroups,
        step(deltaMs: number): void {
            updateAnimationManager(manager, deltaMs);
        },
    };
}
