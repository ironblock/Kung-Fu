import { dampScalar, expDampFactor, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Same constants as the library's `interpolateArcRotateCamera` (Babylon Lite 1.39.0):
 * the default smoothing time constant and the "close enough" threshold in radians.
 */
const INTERPOLATION_FACTOR = 0.1;
const TERMINATION_EPSILON = 0.001;

/**
 * Glide `camera` around its target by `turns` full turns, always towards
 * growing `alpha`, using the library's camera-transition easing
 * (frame-rate-independent exponential damping, as in `interpolateArcRotateCamera`).
 *
 * `interpolateArcRotateCamera` cannot be used directly here: it moves alpha along
 * the shortest arc, so a goal of `alpha + 2π` would not move at all and
 * `alpha + 1.5π` would go backwards. This function uses the same primitives
 * (`expDampFactor`, `dampScalar`, `runFrameInterpolation`) but damps alpha
 * linearly towards the unwrapped goal. Beta, radius and target are never written.
 *
 * Resolves once `camera.alpha === startAlpha + 2π · turns`. Like the library's
 * transition, it rejects if something else changes the camera pose meanwhile.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
    }

    const startAlpha = camera.alpha;
    const goalAlpha = startAlpha + 2 * Math.PI * turns;
    if (goalAlpha === startAlpha) {
        return Promise.resolve();
    }

    let first = true;
    let lastAlpha = 0;
    let lastBeta = 0;
    let lastRadius = 0;
    let lastX = 0;
    let lastY = 0;
    let lastZ = 0;

    const step = (deltaSeconds: number): boolean => {
        if (first) {
            first = false;
            // Same as the library transition: drop any leftover orbit/zoom/pan momentum.
            camera.inertialAlphaOffset = 0;
            camera.inertialBetaOffset = 0;
            camera.inertialRadiusOffset = 0;
            camera.inertialPanningX = 0;
            camera.inertialPanningY = 0;
            if (camera.alpha !== startAlpha) {
                throw new Error("Turntable tour was interrupted before it started.");
            }
        } else if (
            camera.alpha !== lastAlpha ||
            camera.beta !== lastBeta ||
            camera.radius !== lastRadius ||
            camera.target.x !== lastX ||
            camera.target.y !== lastY ||
            camera.target.z !== lastZ
        ) {
            throw new Error("Turntable tour was interrupted.");
        }

        const t = expDampFactor(deltaSeconds, INTERPOLATION_FACTOR);
        const next = dampScalar(camera.alpha, goalAlpha, t);

        if (Math.abs(goalAlpha - next) < TERMINATION_EPSILON) {
            camera.alpha = goalAlpha;
            return false;
        }

        camera.alpha = next;
        if (camera.alpha !== next) {
            // The camera's alpha limits clamped the write; the goal can never be reached.
            throw new Error("Turntable tour is blocked by the camera's alpha limits.");
        }
        lastAlpha = camera.alpha;
        lastBeta = camera.beta;
        lastRadius = camera.radius;
        lastX = camera.target.x;
        lastY = camera.target.y;
        lastZ = camera.target.z;
        return true;
    };

    return runFrameInterpolation(scene, step);
}
