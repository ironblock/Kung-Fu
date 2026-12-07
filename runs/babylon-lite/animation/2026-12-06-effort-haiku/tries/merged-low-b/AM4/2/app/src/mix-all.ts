import {
    createAnimationManager,
    addAnimationGroups,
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

export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // A manager has one blending slot (enableAnimationBlending and
    // enablePropertyAnimationBlending overwrite each other), so the glTF
    // character and the property-based HUD each get their own manager.
    // Managers are not driven by the scene; step() updates both.
    const characterManager: AnimationManager = createAnimationManager({ engine });
    const hudManager: AnimationManager = createAnimationManager();

    enableAnimationBlending(characterManager);
    enablePropertyAnimationBlending(hudManager);

    addAnimationGroups(characterManager, character);

    const hudGroups: AnimationGroup[] = hudClips.map((clip) =>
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
