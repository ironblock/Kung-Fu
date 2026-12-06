import {
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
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
 * animation manager with weighted blending enabled, so that any group whose
 * weight is below 1 (on either side) is mixed by the library.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // One manager for both sides, so weights mix across the character and the HUD.
    // Blending must be enabled before groups are added or played.
    const manager = createAnimationManager({ engine });
    enableAnimationBlending(manager); // glTF (character) groups
    enablePropertyAnimationBlending(manager); // property (HUD) groups

    addAnimationGroups(manager, character);

    const hudGroups: AnimationGroup[] = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(manager, hud, clip, { loop: true });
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
