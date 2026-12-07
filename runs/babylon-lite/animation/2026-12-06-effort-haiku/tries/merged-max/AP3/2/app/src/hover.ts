import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const BOB_HEIGHT = 0.5; // rise above rest at full strength
const CYCLE_MS = 1000; // one full up-and-down bob
const HALF_CYCLE_MS = CYCLE_MS / 2;

/**
 * Makes a pickup bob on `manager`, starting now. `node.position.y` at this call
 * is the rest height. Returns a setter for the strength, from 0 to 1 (starts at 1):
 * at strength s the pickup rises s * BOB_HEIGHT above rest on the same rhythm, and
 * at 0 it stays at rest. A new strength takes effect at the next update and does
 * not restart the bob.
 */
export function startHover(
    manager: AnimationManager,
    node: { position: { y: number } },
): (strength: number) => void {
    const rest = node.position.y;
    let strength = 1;
    let cycleMs = 0; // time into the current cycle, in [0, CYCLE_MS)

    addAnimationTask(
        manager,
        createAnimationTask((_manager, deltaMs) => {
            // With fixedDeltaMs above 0 the manager ignores the delta it is given,
            // so read the fixed step here too.
            const dt = manager.fixedDeltaMs > 0 ? manager.fixedDeltaMs : deltaMs;
            if (Number.isFinite(dt) && dt > 0) {
                cycleMs = (cycleMs + dt) % CYCLE_MS;
            }
            // 0 at rest, rising linearly to 1 at mid-cycle, then falling back to 0.
            const lift =
                cycleMs < HALF_CYCLE_MS
                    ? cycleMs / HALF_CYCLE_MS
                    : (CYCLE_MS - cycleMs) / HALF_CYCLE_MS;
            node.position.y = rest + strength * BOB_HEIGHT * lift;
        }),
    );

    return (value: number) => {
        if (!Number.isFinite(value)) {
            throw new RangeError(`bob strength must be a finite number, got ${value}`);
        }
        strength = Math.min(1, Math.max(0, value));
    };
}
