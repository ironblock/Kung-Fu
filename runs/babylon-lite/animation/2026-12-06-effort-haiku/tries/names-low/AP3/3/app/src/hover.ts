import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const HALF_PERIOD_SECONDS = 0.5;
const FULL_AMPLITUDE = 0.5;

/**
 * Makes `node` bob up and down on `manager`, with a 1 second period.
 * The node rises linearly to `strength * 0.5` above its rest height over the
 * first half of each second and falls back over the second half.
 * Returns a setter for the strength (0..1). A new value takes effect at the
 * next manager update without restarting the bob.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let elapsedSeconds = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedSeconds += deltaMs / 1000;
        const phase = elapsedSeconds - Math.floor(elapsedSeconds); // 0..1 within the second
        // Triangle wave: 0 -> 1 over the first half, 1 -> 0 over the second half.
        const wave = phase < HALF_PERIOD_SECONDS ? phase / HALF_PERIOD_SECONDS : (1 - phase) / HALF_PERIOD_SECONDS;
        node.position.y = restY + strength * FULL_AMPLITUDE * wave;
    });
    task.active = true;
    addAnimationTask(manager, task);

    return (s: number) => {
        strength = s;
    };
}
