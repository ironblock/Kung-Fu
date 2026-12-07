import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000; // one bob: up for half the period, back down for the other half
const HALF_PERIOD_MS = 500;
const PEAK_HEIGHT = 0.5; // height above rest at full strength

/**
 * Bobs `node` above the height it has when this is called, driven by `manager`.
 * Returns a setter for the bob strength (0 to 1, starting at 1). At 0 the node sits at rest.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    // Position in the bob cycle. It advances whatever the strength is, so changing strength never restarts the bob.
    let phaseMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        phaseMs = (phaseMs + deltaMs) % PERIOD_MS;
        // Triangle wave: 0 at the start of the cycle, PEAK_HEIGHT at the halfway point, 0 again at the end.
        const rise = (Math.min(phaseMs, PERIOD_MS - phaseMs) / HALF_PERIOD_MS) * PEAK_HEIGHT;
        node.position.y = restY + strength * rise;
    });
    // The declarations don't say what the factory sets `active` to, so set it explicitly.
    task.active = true;
    addAnimationTask(manager, task);

    return (value: number) => {
        // Picked up by the next manager update.
        strength = Math.min(1, Math.max(0, value));
    };
}
