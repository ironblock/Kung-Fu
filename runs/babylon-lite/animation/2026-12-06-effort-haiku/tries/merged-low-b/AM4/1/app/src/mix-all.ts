import {
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    updateAnimationManager,
} from "@babylonjs/lite";
import type {
    AnimationGroup,
    AnimationManager,
    EngineContext,
    PropertyAnimationClip,
} from "@babylonjs/lite";

/**
 * Plays the character's glTF clips and the HUD's property clips, and steps both.
 *
 * Two managers are used because a manager has a single blending slot:
 * enableAnimationBlending (glTF groups) and enablePropertyAnimationBlending
 * (property groups) overwrite each other on the same manager.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    const characterManager: AnimationManager = createAnimationManager({ engine });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);

    const hudManager: AnimationManager = createAnimationManager({ engine });
    enablePropertyAnimationBlending(hudManager);
    const hudGroups = hudClips.map((clip) =>
        createPropertyAnimationGroup(hudManager, hud, clip, { loop: true }),
    );

    return {
        hudGroups,
        step(deltaMs: number): void {
            updateAnimationManager(characterManager, deltaMs);
            updateAnimationManager(hudManager, deltaMs);
        },
    };
}
