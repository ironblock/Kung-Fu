import {
    addAnimationGroups,
    createAnimationManager,
    createPropertyAnimationGroup,
    enableAnimationBlending,
    enablePropertyAnimationBlending,
    playAnimation,
    updateAnimationManager,
    type AnimationGroup,
    type AnimationManager,
    type EngineContext,
    type PropertyAnimationClip,
} from "@babylonjs/lite";

/**
 * Plays the character's glTF clips and the HUD's property clips on one shared
 * animation manager, with weighted blending enabled for both kinds of target,
 * so that any clip whose weight is below 1 is mixed by the library.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // Enable blending before any group is attached, so every group goes through the mixers.
    const manager: AnimationManager = createAnimationManager({ engine });
    enableAnimationBlending(manager);
    enablePropertyAnimationBlending(manager);

    // Character clips are not yet on any manager.
    addAnimationGroups(manager, character);

    // HUD clips: looping groups on the plain HUD object, in the same order as hudClips.
    const hudGroups: AnimationGroup[] = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(manager, hud, clip, { loop: true });
        // Attach only if the factory did not already attach it to this manager.
        if (group._animationManager !== manager) {
            addAnimationGroups(manager, [group]);
        }
        playAnimation(group);
        return group;
    });

    return {
        hudGroups,
        step(deltaMs: number): void {
            updateAnimationManager(manager, deltaMs);
        },
    };
}
