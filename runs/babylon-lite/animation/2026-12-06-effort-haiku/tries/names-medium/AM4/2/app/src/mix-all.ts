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
import type {
    AnimationGroup,
    EngineContext,
    PropertyAnimationClip,
} from "@babylonjs/lite";

/**
 * Puts the character's glTF clips and the HUD's property clips on one
 * animation manager with weighted blending enabled, so that any clip whose
 * weight is below 1 is blended by the library's own mixer.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    const manager = createAnimationManager({ engine });

    // Weighted blending must be enabled before groups are ticked:
    // glTF groups (character) and property/pointer groups (HUD) use
    // different mixers.
    enableAnimationBlending(manager);
    enablePropertyAnimationBlending(manager);

    // Character clips are already playing and not yet on any manager.
    addAnimationGroups(manager, character);

    const hudGroups: AnimationGroup[] = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(manager, hud, clip, {
            loop: true,
        });
        // Only add if the factory did not already attach it to the manager.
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
