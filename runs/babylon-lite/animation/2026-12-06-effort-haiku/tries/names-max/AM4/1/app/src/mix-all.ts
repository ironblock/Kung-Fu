import {
    addAnimationGroup,
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    getAnimationGroupOwner,
    playAnimation,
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
    // Character (glTF skin) clips and HUD (property) clips go on separate managers so
    // each gets the library's weighted mixer for its own kind; step() advances both.
    const characterManager: AnimationManager = createAnimationManager({ engine });
    enableAnimationBlending(characterManager);
    addAnimationGroups(characterManager, character);

    const hudManager: AnimationManager = createAnimationManager({ engine });
    enablePropertyAnimationBlending(hudManager);

    const hudGroups: AnimationGroup[] = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(hudManager, hud, clip, { loop: true });
        // createPropertyAnimationGroup may already register the group with hudManager;
        // add it only if it is not registered yet.
        if (getAnimationGroupOwner(group) !== hudManager) {
            addAnimationGroup(hudManager, group);
        }
        playAnimation(group);
        return group;
    });

    return {
        hudGroups,
        step(deltaMs: number): void {
            updateAnimationManager(characterManager, deltaMs);
            updateAnimationManager(hudManager, deltaMs);
        },
    };
}
