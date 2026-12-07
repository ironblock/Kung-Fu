import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000; // one full bob per second
const RISE = 0.5; // height above rest at the top of the bob

/**
 * Bobs `node` up and down on `manager`, starting at once from its current height.
 * Returns a setter for the bob strength (0..1); a new value applies at the next update.
 */
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const rest = node.position.y;
    let strength = 1;
    let elapsedMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedMs = (elapsedMs + deltaMs) % PERIOD_MS;
        // Triangle wave: 0 -> 1 over the first half period, 1 -> 0 over the second half.
        const phase = elapsedMs / PERIOD_MS;
        const wave = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
        node.position.y = rest + strength * RISE * wave;
    });

    addAnimationTask(manager, task);

    return (s: number) => {
        strength = s;
    };
}
