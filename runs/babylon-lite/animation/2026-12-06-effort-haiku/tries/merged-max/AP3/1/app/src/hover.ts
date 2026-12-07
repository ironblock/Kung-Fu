import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/** How far the bob rises above rest at full strength. */
const AMPLITUDE = 0.5;

/** One bob cycle: rise for the first half, fall back for the second. */
const PERIOD_MS = 1000;

/**
 * Bobs `node` up and down from the height it has when this is called (its rest
 * height), driven by `manager`'s updates. Returns a setter for the bob's
 * strength, which starts at 1. Values outside 0 to 1 are clamped; NaN throws.
 * A new strength shows at the next update and does not restart the bob.
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } },
): (strength: number) => void {
    const rest = node.position.y;
    let strength = 1;
    let phase = 0; // progress through the current cycle, in [0, 1)

    addAnimationTask(
        manager,
        createAnimationTask((_manager, deltaMs) => {
            phase = (phase + deltaMs / PERIOD_MS) % 1;
            // Rises linearly to 1 at mid-cycle, then falls linearly back to 0.
            const wave = phase < 0.5 ? 2 * phase : 2 - 2 * phase;
            node.position.y = rest + AMPLITUDE * strength * wave;
        }),
    );

    return (value: number) => {
        if (Number.isNaN(value)) {
            throw new RangeError("hover strength must be a number");
        }
        strength = Math.min(1, Math.max(0, value));
    };
}
