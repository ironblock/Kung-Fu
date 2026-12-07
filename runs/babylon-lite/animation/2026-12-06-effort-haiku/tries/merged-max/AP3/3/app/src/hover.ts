import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PERIOD_MS = 1000;
const HALF_PERIOD_MS = PERIOD_MS / 2;
const FULL_RISE = 0.5;

/**
 * Bobs `node` on `manager` around the height it has now (its rest height): each second it
 * rises linearly to 0.5 above rest, then falls back to rest. The returned function sets the
 * strength from the next update on. It scales the rise without restarting the cycle. Values
 * outside 0 to 1 are clamped; NaN and infinities throw.
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } },
): (strength: number) => void {
    const restY = node.position.y;
    let strength = 1;
    let phaseMs = 0;

    addAnimationTask(
        manager,
        createAnimationTask((_manager, deltaMs) => {
            if (Number.isFinite(deltaMs) && deltaMs > 0) {
                phaseMs = (phaseMs + deltaMs) % PERIOD_MS;
            }
            // Time away from the nearest rest point: 0 at rest, HALF_PERIOD_MS at the top.
            const awayFromRestMs = phaseMs < HALF_PERIOD_MS ? phaseMs : PERIOD_MS - phaseMs;
            // Written on every update, so a strength of 0 puts a bobbing node back at rest.
            node.position.y = restY + FULL_RISE * strength * (awayFromRestMs / HALF_PERIOD_MS);
        }),
    );

    return (value: number): void => {
        if (!Number.isFinite(value)) {
            throw new RangeError(`hover strength must be a finite number, got ${value}`);
        }
        strength = Math.min(1, Math.max(0, value));
    };
}
