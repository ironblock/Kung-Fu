import {
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    updateAnimationManager,
} from "@babylonjs/lite";
import type { AnimationGroup, EngineContext, PropertyAnimationClip } from "@babylonjs/lite";

export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // A manager holds one blending mode only: enableAnimationBlending and
    // enablePropertyAnimationBlending share a single slot, the last call wins.
    // The character clips are glTF groups and the HUD clips are property
    // groups, so each set gets its own manager. That lets weights below 1 work
    // on both at once.

    // Character (glTF) manager. glTF groups need an engine for weighted mixing.
    const characterManager = createAnimationManager({ engine });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);

    // HUD (property) manager.
    const hudManager = createAnimationManager();
    enablePropertyAnimationBlending(hudManager);
    const hudGroups: AnimationGroup[] = hudClips.map((clip) =>
        createPropertyAnimationGroup(hudManager, hud, clip, { loop: true }),
    );

    return {
        hudGroups,
        step(deltaMs: number): void {
            // Managers are not driven by a scene, so each one is updated here.
            updateAnimationManager(characterManager, deltaMs);
            updateAnimationManager(hudManager, deltaMs);
        },
    };
}
