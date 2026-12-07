import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const AMPLITUDE = 0.5; // height above rest at full strength
const PERIOD_MS = 1000; // one full bob cycle: 0.5 s up, 0.5 s down

/**
 * Bobs `node` up and down around its current height, driven by `manager`.
 * Returns a setter for the bob strength (0 = still at rest, 1 = full bob).
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } },
): (strength: number) => void {
    const rest = node.position.y;
    let strength = 1;
    let phaseMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        phaseMs = (phaseMs + deltaMs) % PERIOD_MS;
        const phase = phaseMs / PERIOD_MS; // 0..1 within the cycle
        // Linear triangle wave: 0 -> 1 over the first half, 1 -> 0 over the second.
        const wave = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
        node.position.y = rest + strength * AMPLITUDE * wave;
    });
    addAnimationTask(manager, task);

    return (s: number) => {
        strength = s;
    };
}
