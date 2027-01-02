import {
    dampScalar,
    expDampFactor,
    runFrameInterpolation,
} from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

const TwoPi = Math.PI * 2;

/** Same smoothing time constant the library uses for core ArcRotateCamera transitions. */
const SmoothingFactor = 0.1;

/**
 * Below this remaining distance (radians) the camera is placed exactly on its goal.
 * The remaining distance shrinks geometrically, so the final placement is invisible.
 */
const ArrivalEpsilon = 1e-6;

/**
 * Glide the orbit camera around the model by `turns` full turns, in the direction in
 * which `alpha` grows. Distance, beta and target are left untouched. Resolves once
 * `alpha` has arrived at its starting value plus `2π · turns`.
 *
 * This is not `interpolateArcRotateCamera`: that helper moves along the shortest
 * angular arc, so any goal more than half a turn away (or a goal that is a whole number
 * of turns away) is reached the wrong way or not at all. Here `alpha` is damped
 * directly, unwrapped, with the same exponential easing the library uses.
 */
export function spinAround(
    camera: ArcRotateCamera,
    scene: SceneContext,
    turns: number,
): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
    }

    const start = camera.alpha;
    const goal = start + TwoPi * turns;

    // Alpha limits are enforced on every alpha write, so a sweep that leaves the
    // allowed range could never arrive at its goal. Refuse it up front instead.
    if (camera.lowerAlphaLimit !== undefined && camera.lowerAlphaLimit > start) {
        return Promise.reject(new RangeError("spinAround: lowerAlphaLimit is above the starting alpha"));
    }
    if (camera.upperAlphaLimit !== undefined && camera.upperAlphaLimit < goal) {
        return Promise.reject(new RangeError("spinAround: upperAlphaLimit is below the sweep's end alpha"));
    }

    let first = true;
    const step = (deltaSeconds: number): boolean => {
        if (first) {
            // Discard any leftover orbit momentum so it does not add to this motion.
            first = false;
            camera.inertialAlphaOffset = 0;
        }

        if (Math.abs(goal - camera.alpha) < ArrivalEpsilon) {
            camera.alpha = goal;
            return false;
        }

        camera.alpha = dampScalar(camera.alpha, goal, expDampFactor(deltaSeconds, SmoothingFactor));
        return true;
    };

    return runFrameInterpolation(scene, step);
}
