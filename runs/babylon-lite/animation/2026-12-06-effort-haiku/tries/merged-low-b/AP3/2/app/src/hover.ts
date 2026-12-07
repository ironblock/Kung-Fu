import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Makes `node` bob up and down on `manager`, starting at once.
 *
 * The height rises linearly from rest to rest + 0.5 over the first half second,
 * falls back to rest over the second half, and repeats every second.
 * The returned function sets the strength (0..1) of the bob: the peak becomes
 * strength * 0.5 above rest, with the same rhythm. Strength 0 keeps the node at rest.
 *
 * The bob is a task on the manager, so the manager must be updated every frame.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const rest = node.position.y;
    let strength = 1;
    let elapsedMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedMs += deltaMs;
        const phase = (elapsedMs % 1000) / 1000; // 0..1 within one bob cycle
        const triangle = Math.min(phase, 1 - phase); // 0 -> 0.5 -> 0 over the cycle
        node.position.y = rest + strength * triangle;
    });

    addAnimationTask(manager, task);

    return (s: number) => {
        strength = s;
    };
}
