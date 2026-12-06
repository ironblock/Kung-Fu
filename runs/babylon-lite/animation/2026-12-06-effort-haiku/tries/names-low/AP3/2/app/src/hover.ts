import { createAnimationTask, addAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PEAK_HEIGHT = 0.5; // rise above rest at full strength
const PERIOD_SECONDS = 1; // full up-and-down cycle

/**
 * Makes `node` bob above its current (rest) height, driven by `manager`.
 * Returns a setter for the bob strength in [0, 1]; the new value takes effect
 * on the next manager update without restarting the bob.
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } }
): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let elapsedSeconds = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedSeconds += deltaMs / 1000;
        // Position within the cycle, in [0, 1).
        const phase = (elapsedSeconds % PERIOD_SECONDS) / PERIOD_SECONDS;
        // Triangle wave: 0 at rest, 1 at the peak (mid-cycle), back to 0.
        const wave = 1 - Math.abs(2 * phase - 1);
        node.position.y = restY + strength * PEAK_HEIGHT * wave;
    });
    task.active = true;
    addAnimationTask(manager, task);

    return (s: number) => {
        strength = Math.min(1, Math.max(0, s));
    };
}
