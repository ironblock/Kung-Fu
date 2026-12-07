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
    type AnimationGroup,
    type EngineContext,
    type PropertyAnimationClip,
} from "@babylonjs/lite";

/**
 * Puts the character's glTF clips and the HUD's property clips on one
 * animation manager with weighted blending enabled, so that any weight
 * below 1 (on either side, or both) is resolved by the library's own mixer.
 */
export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    const manager = createAnimationManager({ engine });

    // Blending must be enabled before groups are mixed. The glTF mixer covers
    // the character's bones; the property/pointer mixer covers the HUD object.
    enableAnimationBlending(manager);
    enablePropertyAnimationBlending(manager);

    // The character groups are playing and are not on any manager yet.
    addAnimationGroups(manager, character);

    const hudGroups = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(manager, hud, clip, { loop: true });
        // Only add the group if the factory did not already register it.
        if (getAnimationGroupOwner(group) !== manager) {
            addAnimationGroup(manager, group);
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
