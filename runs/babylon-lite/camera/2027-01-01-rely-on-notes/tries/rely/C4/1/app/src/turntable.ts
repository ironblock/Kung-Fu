import { interpolateArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Largest alpha change given to one library transition. The library moves alpha
 * along the shortest arc, so a goal more than half a turn away (or exactly a whole
 * number of turns away, which has a zero-length shortest arc and would snap at once)
 * would not spin the camera the intended way. Keeping each step at a quarter turn
 * leaves a wide margin on both sides.
 */
const MAX_STEP_RADIANS = Math.PI / 2;

/**
 * Glide the orbit camera around the model by `turns` full turns in the direction
 * alpha grows, using the library's arc-rotate transition for each step.
 *
 * Distance (radius), height angle (beta) and the look-at point (target) are left
 * to the library's "omitted goal" rule, so they keep their values. The spin is
 * split into consecutive transitions, each at most a quarter turn, and each
 * transition is awaited before the next starts. The promise resolves with alpha
 * equal to its starting value plus `2 * Math.PI * turns`.
 *
 * Notes:
 * - Any interaction that moves the camera while the spin runs rejects the promise.
 * - If the camera has alpha limits, the spin stops at the limit and the promise
 *   still resolves, so alpha will not reach the full goal in that case.
 *
 * @param camera - The orbit camera to move.
 * @param scene - The scene whose render loop drives the transitions.
 * @param turns - Number of full turns to spin; must be a positive, finite number.
 */
export async function spinAround(
    camera: ArcRotateCamera,
    scene: SceneContext,
    turns: number,
): Promise<void> {
    if (!Number.isFinite(turns) || turns <= 0) {
        throw new RangeError(`spinAround: turns must be a positive finite number, got ${turns}`);
    }

    const start = camera.alpha;
    const total = 2 * Math.PI * turns;
    const steps = Math.ceil(total / MAX_STEP_RADIANS);

    for (let k = 1; k <= steps; k++) {
        // Each goal is unwrapped (not reduced mod 2π), and the last one is exactly the end value.
        const goalAlpha = k === steps ? start + total : start + (total * k) / steps;
        await interpolateArcRotateCamera(camera, scene, { alpha: goalAlpha });
    }
}
