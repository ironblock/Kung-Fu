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
import type { AnimationGroup, EngineContext, PropertyAnimationClip } from "@babylonjs/lite";

export function createMixer(
    engine: EngineContext,
    character: readonly AnimationGroup[],
    hud: object,
    hudClips: readonly PropertyAnimationClip[],
): { hudGroups: AnimationGroup[]; step(deltaMs: number): void } {
    // One manager runs both the character and the HUD, so the library's
    // weighted mixers see all of their groups together.
    // fixedDeltaMs: 0 (assumed to mean no fixed step) so step(deltaMs) advances
    // every clip by exactly deltaMs.
    const manager = createAnimationManager({ engine, fixedDeltaMs: 0 });

    // Enable blending before any group is added to the manager.
    enableAnimationBlending(manager);
    enablePropertyAnimationBlending(manager);

    addAnimationGroups(manager, character);

    const hudGroups = hudClips.map((clip) => {
        const group = createPropertyAnimationGroup(manager, hud, clip, { loop: true });
        // createPropertyAnimationGroup may already attach the group to the manager;
        // add it only if it did not.
        if (getAnimationGroupOwner(group) !== manager) {
            addAnimationGroup(manager, group);
        }
        playAnimation(group);
        return group;
    });

    return {
        hudGroups,
        // Our own frame loop drives the manager. Do not call startAnimationManager,
        // which would start a second loop.
        step(deltaMs: number): void {
            updateAnimationManager(manager, deltaMs);
        },
    };
}
