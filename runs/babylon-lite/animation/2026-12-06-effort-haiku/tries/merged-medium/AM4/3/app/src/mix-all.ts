import {
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    updateAnimationManager,
} from "@babylonjs/lite";
import type { AnimationGroup, EngineContext, PropertyAnimationClip } from "@babylonjs/lite";

/**
 * Plays the character's glTF clips and the HUD's property clips and returns a
 * per-frame stepper.
 *
 * The character and the HUD use two separate managers because a manager has a
 * single blending slot: enableAnimationBlending (glTF) and
 * enablePropertyAnimationBlending (property tracks) cannot both be enabled on
 * one manager, the last call wins. The two sets of clips never write the same
 * target, so keeping them apart does not change what is mixed.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // Character: glTF groups. The engine is required for weighted glTF groups.
    const characterManager = createAnimationManager({ engine });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);

    // HUD: property groups on a plain object. createPropertyAnimationGroup
    // attaches each group to the manager and starts it playing.
    const hudManager = createAnimationManager();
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
