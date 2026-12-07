import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// Bob cycle: rises 0.5 over the first half second, falls back over the next half,
// repeating every second. Both legs are linear (steady rate).
const AMPLITUDE = 0.5;
const PERIOD_SECONDS = 1;

export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const rest = node.position.y;
    let strength = 1;
    let phase = 0; // position in the cycle, kept in [0, 1)

    const task = createAnimationTask((_manager, deltaMs) => {
        phase += deltaMs / 1000 / PERIOD_SECONDS;
        phase -= Math.floor(phase);
        // Triangle wave: 0 -> 1 over [0, 0.5), 1 -> 0 over [0.5, 1).
        const tri = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
        node.position.y = rest + strength * AMPLITUDE * tri;
    });

    addAnimationTask(manager, task);

    return (s: number) => {
        // Read on the next update; does not reset the phase.
        strength = s;
    };
}
