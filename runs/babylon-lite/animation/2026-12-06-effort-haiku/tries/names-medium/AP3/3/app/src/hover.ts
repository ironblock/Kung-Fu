import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000;
const PEAK_HEIGHT = 0.5;

/**
 * Makes a pickup bob above its rest height. The rest height is read from
 * `node.position.y` at call time. The bob rises linearly to `PEAK_HEIGHT` above
 * rest over the first half of each second, then falls back to rest over the
 * second half, and repeats. The returned function sets the strength (0..1,
 * clamped): the peak becomes `strength * PEAK_HEIGHT`. A new strength takes
 * effect on the next update and does not change the bob's timing.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let phaseMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        phaseMs = (phaseMs + deltaMs) % PERIOD_MS;
        const p = phaseMs / PERIOD_MS;
        // Triangle wave: 0 -> 1 over the first half, 1 -> 0 over the second half.
        const tri = p < 0.5 ? 2 * p : 2 - 2 * p;
        node.position.y = restY + strength * PEAK_HEIGHT * tri;
    });
    addAnimationTask(manager, task);

    return (s: number) => {
        strength = Math.min(1, Math.max(0, s));
    };
}
