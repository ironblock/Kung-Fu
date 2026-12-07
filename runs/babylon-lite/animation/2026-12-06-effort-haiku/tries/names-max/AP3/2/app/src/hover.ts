import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000; // one full bob: rise, then fall back to rest
const HALF_PERIOD_MS = PERIOD_MS / 2;
const PEAK_HEIGHT = 0.5; // height above rest at strength 1

/**
 * Bobs `node` on `manager` around the height it has when this is called.
 * Returns a setter for the bob strength (0 to 1, starts at 1). A new strength shows
 * at the next manager update and does not restart the bob.
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } },
): (strength: number) => void {
    const restY = node.position.y;
    let bobStrength = 1;
    let phaseMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        phaseMs = (phaseMs + deltaMs) % PERIOD_MS;
        // 0 at rest, rising linearly to 1 at half a period, then falling back to 0.
        const wave =
            phaseMs < HALF_PERIOD_MS
                ? phaseMs / HALF_PERIOD_MS
                : (PERIOD_MS - phaseMs) / HALF_PERIOD_MS;
        node.position.y = restY + bobStrength * PEAK_HEIGHT * wave;
    });
    task.active = true;
    addAnimationTask(manager, task);

    return (strength: number): void => {
        bobStrength = strength;
    };
}
