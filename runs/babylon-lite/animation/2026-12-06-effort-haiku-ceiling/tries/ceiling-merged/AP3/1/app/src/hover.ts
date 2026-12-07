import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/** One full bob (up and back down), in milliseconds. */
const PERIOD_MS = 1000;
/** Time spent rising (and, after it, falling), in milliseconds. */
const HALF_PERIOD_MS = PERIOD_MS / 2;
/** Peak height above rest at full strength. */
const AMPLITUDE = 0.5;

/**
 * Starts a pickup bobbing on `manager`, around the height `node.position.y`
 * has right now (its rest height).
 *
 * Every second the pickup rises at a steady rate to `strength * 0.5` above
 * rest over half a second, then comes back down to rest over the next half.
 *
 * The bob runs as a plain animation task, not as a property animation group:
 * - strength must scale the offset from rest, but a group's weight scales the
 *   whole written value, needs manager-wide blending (which would change how
 *   every other group on a shared manager mixes), and at weight 0 the
 *   property is not written at all;
 * - group key values are stored as float32, so keys holding the absolute
 *   height would not return exactly to rest.
 * A task only touches this one node, so many pickups can share one manager.
 *
 * Nothing is written until the manager's next update, which (like the
 * library's groups) advances time first and then writes.
 *
 * @returns A function that sets the bob's strength, from 0 (sits still at
 * rest) to 1 (the default). The new strength first shows at the next update
 * and does not restart the bob.
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } },
): (strength: number) => void {
    const rest = node.position.y;
    let strength = 1;
    // Time into the current one-second cycle, kept in milliseconds so that
    // whole-millisecond steps add up exactly.
    let phaseMs = 0;

    const task = createAnimationTask((mgr, deltaMs) => {
        // With fixedDeltaMs above 0 the manager steps by that and ignores the
        // delta it was given; do the same in case the raw delta is passed on.
        const stepMs = mgr.fixedDeltaMs > 0 ? mgr.fixedDeltaMs : deltaMs;
        if (!Number.isFinite(stepMs) || stepMs < 0) {
            return;
        }
        phaseMs = (phaseMs + stepMs) % PERIOD_MS;
        // 0 at rest, 1 at the top: up over the first half, down over the second.
        const sinceRest = phaseMs <= HALF_PERIOD_MS ? phaseMs : PERIOD_MS - phaseMs;
        const lift = sinceRest / HALF_PERIOD_MS;
        node.position.y = rest + strength * AMPLITUDE * lift;
    });
    addAnimationTask(manager, task);

    return (value: number): void => {
        if (Number.isNaN(value)) {
            throw new RangeError("Hover strength must be a number from 0 to 1.");
        }
        // Only stored here; the task applies it at the next update.
        strength = Math.min(1, Math.max(0, value));
    };
}
