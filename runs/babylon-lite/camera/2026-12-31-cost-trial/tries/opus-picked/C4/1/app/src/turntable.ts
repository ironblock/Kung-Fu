import { dampScalar, expDampFactor, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

/**
 * Same constants `interpolateArcRotateCamera` uses in Babylon Lite 1.39.0
 * (lib/camera/arc-rotate-interpolate.js), so the tour eases exactly like the
 * library's own camera transitions.
 */
const InterpolationFactor = 0.1;
const TerminationEpsilon = 0.001;

/**
 * Orbit the camera around its target by `turns` full turns, in the direction of
 * growing `alpha`, using the library's frame-rate-independent easing.
 *
 * Why not just call `interpolateArcRotateCamera`? It moves alpha along the
 * *shortest arc* mod 2π: a goal of `alpha + 2π` has zero remaining distance, so
 * it snaps to the goal on the first frame without moving, and a goal of
 * `alpha + 1.5π` would go backwards by 0.5π. So this drives the same easing
 * (`expDampFactor` + damping, same factor and end epsilon, same frame driver)
 * on the *unwrapped* alpha instead. beta, radius and target are never written.
 *
 * Resolves with `camera.alpha === start + 2π·turns` exactly. Rejects if the
 * camera's alpha limits make that goal unreachable, or (like the library's
 * transition) if something else changes alpha mid-tour.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
    }

    let goalAlpha = 0;
    let lastAlpha = 0;
    let first = true;

    const step = (deltaSeconds: number): boolean => {
        if (first) {
            first = false;
            // Start from the pose at the first frame, as the library does, and
            // drop any leftover inertia so the controls don't fight the tour.
            goalAlpha = camera.alpha + 2 * Math.PI * turns;
            const lower = camera.lowerAlphaLimit;
            const upper = camera.upperAlphaLimit;
            if ((lower !== undefined && goalAlpha < lower) || (upper !== undefined && goalAlpha > upper)) {
                throw new RangeError(
                    `spinAround: goal alpha ${goalAlpha} is outside the camera's alpha limits [${lower}, ${upper}]`
                );
            }
            camera.inertialAlphaOffset = 0;
            camera.inertialBetaOffset = 0;
            camera.inertialRadiusOffset = 0;
            camera.inertialPanningX = 0;
            camera.inertialPanningY = 0;
        } else if (camera.alpha !== lastAlpha) {
            throw new Error("Turntable tour was interrupted.");
        }

        const t = expDampFactor(deltaSeconds, InterpolationFactor);
        camera.alpha = dampScalar(camera.alpha, goalAlpha, t);

        if (Math.abs(goalAlpha - camera.alpha) < TerminationEpsilon) {
            camera.alpha = goalAlpha;
            return false;
        }
        lastAlpha = camera.alpha;
        return true;
    };

    return runFrameInterpolation(scene, step);
}
