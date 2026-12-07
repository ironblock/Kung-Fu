import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000; // one full rise and fall
const PEAK_HEIGHT = 0.5; // how far above rest the bob reaches at full strength

// Bobs `node` on `manager`, which the app updates every frame. `node.position.y` at the
// time of the call is the rest height. The returned setter sets the strength (0 to 1);
// a new value applies from the next update and does not restart the bob.
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let elapsedMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedMs = (((elapsedMs + deltaMs) % PERIOD_MS) + PERIOD_MS) % PERIOD_MS;
        const phase = elapsedMs / PERIOD_MS;
        // Rises in a straight line over the first half of the cycle, falls back over the second half.
        const lift = phase < 0.5 ? 2 * phase : 2 * (1 - phase); // 0 at rest, 1 at the top
        node.position.y = restY + strength * PEAK_HEIGHT * lift;
    });
    task.active = true;
    addAnimationTask(manager, task);

    return (value: number) => {
        strength = Math.min(1, Math.max(0, value));
    };
}
