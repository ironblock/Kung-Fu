import { dampScalar, expDampFactor, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Same smoothing time constant the library's `interpolateArcRotateCamera` uses by
 * default, so the glide uses the library's own frame-rate-independent easing.
 */
const SmoothingFactor = 0.1;

/**
 * Remaining alpha distance (radians) below which the glide lands exactly on the goal.
 * Kept far below a pixel of orbit motion so the final snap is not visible.
 */
const TerminationEpsilon = 1e-9;

/**
 * Glide the orbit camera's alpha by `turns` full turns, always in the direction in
 * which alpha grows. Distance, beta (height angle), radius and target are not touched.
 *
 * This does not use `interpolateArcRotateCamera`: that function moves alpha along the
 * shortest arc modulo 2π, so a goal of `alpha + 2π·turns` does not spin the camera
 * for whole turns and moves it backwards for 0.75 turns. Instead this drives alpha
 * along the unwrapped path with the same per-frame damping step the library uses.
 *
 * The promise resolves on the frame the camera lands, with `alpha` set exactly to
 * `startAlpha + 2π·turns`. It rejects if the pose is changed by something else during
 * the glide (as the library's own transitions do), or if the spin would cross the
 * camera's alpha limits.
 *
 * @param camera - The orbit camera to move.
 * @param scene - The scene whose render loop drives the glide.
 * @param turns - Number of full turns; a finite value `>= 0`.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
    }

    const startAlpha = camera.alpha;
    const goalAlpha = startAlpha + 2 * Math.PI * turns;
    for (const alpha of [startAlpha, goalAlpha]) {
        const belowLower = camera.lowerAlphaLimit !== undefined && alpha < camera.lowerAlphaLimit;
        const aboveUpper = camera.upperAlphaLimit !== undefined && alpha > camera.upperAlphaLimit;
        if (belowLower || aboveUpper) {
            return Promise.reject(
                new RangeError(`spinAround: alpha ${alpha} is outside the camera's alpha limits`),
            );
        }
    }

    // Tolerance for "landed": the fixed epsilon, or float resolution for very large alpha.
    const tolerance = Math.max(TerminationEpsilon, 4 * Number.EPSILON * Math.max(1, Math.abs(goalAlpha)));

    let first = true;
    let lastAlpha = 0;
    let lastBeta = 0;
    let lastRadius = 0;
    let lastTargetX = 0;
    let lastTargetY = 0;
    let lastTargetZ = 0;

    const step = (deltaSeconds: number): boolean => {
        if (first) {
            first = false;
            // Drop leftover input inertia so it cannot move the camera during the glide.
            camera.inertialAlphaOffset = 0;
            camera.inertialBetaOffset = 0;
            camera.inertialRadiusOffset = 0;
            camera.inertialPanningX = 0;
            camera.inertialPanningY = 0;
        } else if (
            camera.alpha !== lastAlpha ||
            camera.beta !== lastBeta ||
            camera.radius !== lastRadius ||
            camera.target.x !== lastTargetX ||
            camera.target.y !== lastTargetY ||
            camera.target.z !== lastTargetZ
        ) {
            throw new Error("spinAround was interrupted: the camera was moved during the glide.");
        }

        const t = expDampFactor(deltaSeconds, SmoothingFactor);
        camera.alpha = dampScalar(camera.alpha, goalAlpha, t);

        if (Math.abs(goalAlpha - camera.alpha) < tolerance) {
            camera.alpha = goalAlpha;
            return false;
        }

        lastAlpha = camera.alpha;
        lastBeta = camera.beta;
        lastRadius = camera.radius;
        lastTargetX = camera.target.x;
        lastTargetY = camera.target.y;
        lastTargetZ = camera.target.z;
        return true;
    };

    return runFrameInterpolation(scene, step);
}
