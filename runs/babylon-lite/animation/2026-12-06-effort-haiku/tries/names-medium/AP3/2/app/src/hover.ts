import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000; // one full bob cycle
const HALF_PERIOD_MS = 500; // rise time, and fall time
const RISE = 0.5; // height above rest at full strength

/**
 * Makes `node` bob above its rest height (the y it has now) on `manager`.
 * Returns a setter for the bob strength in [0, 1]; the new value takes
 * effect at the next manager update without restarting the bob cycle.
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } },
): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let elapsedMs = 0; // position within the current cycle, in [0, PERIOD_MS)

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedMs = (elapsedMs + deltaMs) % PERIOD_MS;
        // Linear triangle wave: 0 -> 1 over the first half, 1 -> 0 over the second.
        const phase = elapsedMs / HALF_PERIOD_MS; // 0..2
        const wave = phase < 1 ? phase : 2 - phase;
        node.position.y = restY + strength * RISE * wave;
    });
    addAnimationTask(manager, task);

    return (s: number) => {
        strength = s;
    };
}
