import {
    addAnimationGroup,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    getAnimationGroups,
    goToFrame,
    playAnimation,
    stopAnimation,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const RISE_SECONDS = 0.2;
const FALL_SECONDS = 0.2;

/**
 * Returns a function that starts one scale pulse on `button` per call.
 * The pulse takes scale from 1 to 1.5 over 0.2 s, then back to 1 over the next 0.2 s,
 * and the button then rests at 1. A call during a pulse restarts it from the beginning.
 * Nothing happens until the first call. The pulse advances as `manager` is updated.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    const clip = createPropertyAnimationClip("pulse", [
        {
            path: "scale",
            interpolation: "linear",
            keys: [
                { time: 0, value: REST_SCALE },
                { time: RISE_SECONDS, value: PEAK_SCALE },
                { time: RISE_SECONDS + FALL_SECONDS, value: REST_SCALE },
            ],
        },
    ]);

    // Created on the first press, so nothing exists (or moves) before then.
    let group: AnimationGroup | undefined;

    return () => {
        if (group === undefined) {
            group = createPropertyAnimationGroup(manager, button, clip, { loop: false });
        }
        // Stop whatever this group is doing, re-add it if the manager no longer holds it
        // (for example after an earlier pulse ended), then play from frame 0.
        stopAnimation(group);
        if (!getAnimationGroups(manager).includes(group)) {
            addAnimationGroup(manager, group);
        }
        goToFrame(group, 0);
        playAnimation(group);
    };
}
