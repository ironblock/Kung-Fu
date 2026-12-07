import {
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    playAnimation,
    updateAnimationManager,
    type AnimationGroup,
    type EngineContext,
    type PropertyAnimationClip,
} from "@babylonjs/lite";

/**
 * Plays the character's glTF clips and the HUD's property clips, and steps both.
 *
 * A manager has one blending slot: enableAnimationBlending (glTF) and
 * enablePropertyAnimationBlending (property) fill it, and the last call wins.
 * So the character and the HUD each get their own manager.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // Weighted glTF groups (weight != 1) need the manager to have an engine.
    const characterManager = createAnimationManager({ engine });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);
    // step() only moves playing groups. Only playAnimation starts a glTF group
    // that is stopped, so make sure each one is playing.
    for (const group of character) {
        playAnimation(group);
    }

    const hudManager = createAnimationManager({ engine });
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
