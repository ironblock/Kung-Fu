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

/**
 * Puts the character's glTF clips and the HUD's property clips on one animation
 * manager with weighted blending enabled, so weights set through setAnimationWeight
 * are mixed by the library on both the character's bones and the HUD.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    const manager = createAnimationManager({ engine });

    // Enable blending before any group is added, so both mixers are in place from the start.
    enableAnimationBlending(manager);
    enablePropertyAnimationBlending(manager);

    addAnimationGroups(manager, character);

    const hudGroups = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(manager, hud, clip, { loop: true });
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
