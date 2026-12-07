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
 * Drives the character's glTF clips and the HUD's property clips.
 *
 * The two sets go on separate managers because the library keeps a single
 * blending slot per manager (enableAnimationBlending and
 * enablePropertyAnimationBlending overwrite each other). The character needs
 * the glTF weighted mixer; the HUD needs the property weighted mixer.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // Character: weighted glTF mixing. Weights other than 1 need the manager's engine.
    const characterManager = createAnimationManager({ engine });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);

    // HUD: weighted property mixing. createPropertyAnimationGroup attaches each group
    // to this manager and starts it playing; loop: true is passed explicitly.
    const hudManager = createAnimationManager();
    enablePropertyAnimationBlending(hudManager);
    const hudGroups = hudClips.map((clip) =>
        createPropertyAnimationGroup(hudManager, hud, clip, { loop: true }),
    );

    return {
        hudGroups,
        step(deltaMs: number): void {
            // Each update advances time first, then writes, so both managers are
            // stepped by the same delta (in milliseconds).
            updateAnimationManager(characterManager, deltaMs);
            updateAnimationManager(hudManager, deltaMs);
        },
    };
}
