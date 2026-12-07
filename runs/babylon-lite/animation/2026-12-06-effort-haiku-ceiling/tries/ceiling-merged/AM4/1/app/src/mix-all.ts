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
    // A manager has a single blending slot: enableAnimationBlending (glTF groups)
    // and enablePropertyAnimationBlending (property groups) replace each other,
    // the last call winning. To have weights honoured on the character and on
    // the HUD at the same time, each gets its own manager.

    // Character: weighted glTF groups make the update throw unless the manager
    // has an engine. Once a manager holds the groups, the scene no longer
    // advances them, so they are ticked only here.
    const characterManager = createAnimationManager({ engine });
    addAnimationGroups(characterManager, character);
    enableAnimationBlending(characterManager);

    // HUD: createPropertyAnimationGroup attaches each group to the manager and
    // starts it playing. A clip whose keys all sit at time 0 has duration 0 and
    // would throw without a toTime, so such a (constant) clip gets one.
    const hudManager = createAnimationManager();
    const hudGroups = hudClips.map((clip) =>
        createPropertyAnimationGroup(
            hudManager,
            hud,
            clip,
            clip.duration > 0 ? { loop: true } : { loop: true, toTime: 1 },
        ),
    );
    enablePropertyAnimationBlending(hudManager);

    return {
        hudGroups,
        step(deltaMs: number): void {
            updateAnimationManager(characterManager, deltaMs);
            updateAnimationManager(hudManager, deltaMs);
        },
    };
}
