import type { AnimationGroup, EngineContext, PropertyAnimationClip } from "@babylonjs/lite";
import {
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    playAnimation,
    updateAnimationManager,
} from "@babylonjs/lite";

// A manager has one blending slot: enableAnimationBlending (glTF weights) and
// enablePropertyAnimationBlending (property weights) overwrite each other, so
// the character and the HUD each get their own manager.
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // Weighted glTF groups throw on update without an engine on the manager.
    const characterManager = createAnimationManager({ engine });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);
    // Make sure every clip plays (createAnimationGroups starts only the first).
    for (const group of character) {
        playAnimation(group);
    }

    const hudManager = createAnimationManager({ engine });
    enablePropertyAnimationBlending(hudManager);
    const hudGroups = hudClips.map((clip) =>
        createPropertyAnimationGroup(
            hudManager,
            hud,
            clip,
            // Creation throws unless toTime is past fromTime, so a clip with no span gets one.
            clip.duration > 0 ? { loop: true } : { loop: true, toTime: 1 },
        ),
    );

    return {
        hudGroups,
        step(deltaMs: number): void {
            updateAnimationManager(characterManager, deltaMs);
            updateAnimationManager(hudManager, deltaMs);
        },
    };
}
