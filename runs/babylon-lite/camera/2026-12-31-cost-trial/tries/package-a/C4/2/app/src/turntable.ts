import { expDampFactor, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

const TWO_PI = Math.PI * 2;

/** Same smoothing time constant the library's ArcRotateCamera transitions use by default. */
const SMOOTHING_FACTOR = 0.1;

/** Stop once alpha is this close to its goal (radians). The final snap is never larger than this. */
const ARRIVAL_EPSILON = 1e-4;

/** Cap on the frame time fed to the easing, so one stalled frame cannot leap the camera. */
const MAX_FRAME_SECONDS = 1 / 20;

/**
 * Glide the orbit camera around its target by `turns` full turns, in the direction
 * in which `alpha` grows. Radius, beta (height angle) and target are left untouched.
 *
 * The library's `interpolateArcRotateCamera` cannot be used here: it moves alpha along
 * the shortest arc, so a goal of `start + 2π` reads as "already there". Instead this
 * drives the same exponential damping (`expDampFactor`) over the unwrapped alpha
 * distance, through the library's own per-frame scheduler (`runFrameInterpolation`).
 *
 * Rejects if something else moves the camera while the spin runs.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(new RangeError(`spinAround: turns must be a finite, non-negative number (got ${turns})`));
    }

    const goalAlpha = camera.alpha + TWO_PI * turns;

    // Pose as last written by this spin, used to detect outside changes.
    let lastAlpha = camera.alpha;
    let lastBeta = camera.beta;
    let lastRadius = camera.radius;
    let lastTx = camera.target.x;
    let lastTy = camera.target.y;
    let lastTz = camera.target.z;
    let first = true;

    const record = (): void => {
        lastAlpha = camera.alpha;
        lastBeta = camera.beta;
        lastRadius = camera.radius;
        lastTx = camera.target.x;
        lastTy = camera.target.y;
        lastTz = camera.target.z;
    };

    const step = (deltaSeconds: number): boolean => {
        if (
            camera.alpha !== lastAlpha ||
            camera.beta !== lastBeta ||
            camera.radius !== lastRadius ||
            camera.target.x !== lastTx ||
            camera.target.y !== lastTy ||
            camera.target.z !== lastTz
        ) {
            throw new Error("spinAround: camera was moved by something else");
        }

        if (first) {
            first = false;
            // Drop any leftover input inertia, as the library's own camera transitions do.
            camera.inertialAlphaOffset = 0;
            camera.inertialBetaOffset = 0;
            camera.inertialRadiusOffset = 0;
            camera.inertialPanningX = 0;
            camera.inertialPanningY = 0;
        }

        const t = expDampFactor(Math.min(deltaSeconds, MAX_FRAME_SECONDS), SMOOTHING_FACTOR);
        const next = camera.alpha + (goalAlpha - camera.alpha) * t;
        if (Math.abs(goalAlpha - next) < ARRIVAL_EPSILON) {
            camera.alpha = goalAlpha;
            return false;
        }
        camera.alpha = next;
        record();
        return true;
    };

    return runFrameInterpolation(scene, step);
}
