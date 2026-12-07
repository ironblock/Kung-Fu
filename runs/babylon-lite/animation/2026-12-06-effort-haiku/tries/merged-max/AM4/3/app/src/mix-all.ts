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
 * Runs the character's glTF clips and the HUD's property clips on separate managers.
 * Call step(deltaMs) once per frame to advance both.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // enableAnimationBlending and enablePropertyAnimationBlending share one slot per manager,
    // so each side gets its own manager. Weighted glTF groups throw on update unless their
    // manager has an engine. fixedDeltaMs 0 makes each update use the deltaMs given to step.
    const characterManager = createAnimationManager({ engine, fixedDeltaMs: 0 });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);

    const hudManager = createAnimationManager({ fixedDeltaMs: 0 });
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
