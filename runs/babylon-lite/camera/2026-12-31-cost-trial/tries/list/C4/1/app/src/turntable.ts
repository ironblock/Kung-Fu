import { expDampFactor, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

// Same time constant as the library's interpolateArcRotateCamera default, so the
// easing curve is the library's own.
const InterpolationFactor = 0.1;

// Remaining sweep (radians) below which the camera snaps to the exact end alpha.
const TerminationEpsilon = 1e-4;

const TwoPi = Math.PI * 2;

/**
 * Glide an ArcRotate camera around its target by `turns` full turns, always in
 * the direction in which `alpha` grows. Only `alpha` is written, so the distance,
 * the beta (height angle) and the target stay as they are.
 *
 * interpolateArcRotateCamera is not used here: it takes the shortest arc modulo
 * 2π, so a goal of `alpha + 2π·turns` would resolve on its first frame without
 * sweeping. This driver tracks an unwrapped alpha instead and eases it toward
 * `start + 2π·turns` with the same exponential damping.
 *
 * Resolves once the camera has arrived, with `alpha === start + 2π·turns`.
 * Rejects if `turns` is negative or not finite, or if the camera has alpha limits
 * that the sweep would cross.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
    }

    const start = camera.alpha;
    const goal = start + TwoPi * turns;
    if (turns === 0) {
        return Promise.resolve();
    }

    // Alpha is clamped by the camera's limits on every write. If the sweep
    // [start, goal] leaves the limits, the camera would stop short, so refuse.
    const lower = camera.lowerAlphaLimit;
    const upper = camera.upperAlphaLimit;
    if ((lower !== undefined && start < lower) || (upper !== undefined && goal > upper)) {
        return Promise.reject(new Error("spinAround: the camera's alpha limits would stop the spin"));
    }

    // Unwrapped alpha, advanced by the damping step each frame.
    let alpha = start;
    let started = false;

    return runFrameInterpolation(scene, (deltaSeconds) => {
        if (!started) {
            // Leftover inertia from earlier input would keep moving the camera;
            // drop it so only this spin changes the pose.
            started = true;
            camera.inertialAlphaOffset = 0;
            camera.inertialBetaOffset = 0;
            camera.inertialRadiusOffset = 0;
            camera.inertialPanningX = 0;
            camera.inertialPanningY = 0;
        }

        const t = expDampFactor(deltaSeconds, InterpolationFactor);
        alpha += (goal - alpha) * t;

        if (Math.abs(goal - alpha) < TerminationEpsilon) {
            camera.alpha = goal;
            return false;
        }
        camera.alpha = alpha;
        return true;
    });
}
