import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const CYCLE_MS = 1000;
const HALF_CYCLE_MS = CYCLE_MS / 2;
const PEAK_HEIGHT = 0.5;

/**
 * Makes a pickup bob above its rest height. The bob is driven by a task on
 * `manager`, so it advances whenever the caller updates the manager.
 * Returns a setter for the bob strength (0..1); a new value takes effect on
 * the next update without restarting the bob.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let elapsedMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedMs = (elapsedMs + deltaMs) % CYCLE_MS;
        // Triangle wave: 0 at rest, 1 at the peak (half a second), back to 0 at the cycle end.
        const phase = elapsedMs / HALF_CYCLE_MS; // 0..2
        const tri = 1 - Math.abs(phase - 1);     // 0..1..0
        node.position.y = restY + strength * PEAK_HEIGHT * tri;
    });
    addAnimationTask(manager, task);

    return (s: number) => {
        strength = s;
    };
}
