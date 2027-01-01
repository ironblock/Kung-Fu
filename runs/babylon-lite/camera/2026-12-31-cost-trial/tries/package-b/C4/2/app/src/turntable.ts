import { dampScalar, expDampFactor, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

// Same time constant as the library's interpolateArcRotateCamera default, so the
// glide uses the library's camera-transition easing.
const TimeConstant = 0.1;

// Below this remaining distance (radians) the camera is set exactly to the goal.
// The damped approach never quite arrives, so this is the final snap; at 1e-9 rad
// it is far below anything visible.
const ArrivalEpsilon = 1e-9;

const TwoPi = Math.PI * 2;

/**
 * Glide an arc-rotate camera around its target by `turns` full turns, in the
 * direction in which `alpha` grows. Distance (`radius`), height angle (`beta`)
 * and the look-at point (`target`) are left untouched.
 *
 * This deliberately does not use `interpolateArcRotateCamera`: that function moves
 * alpha along the shortest arc, so a goal of `start + 2π·turns` would not move at
 * all for whole turns and would go backwards for 0.75 turns. Instead, alpha is
 * damped toward the unwrapped goal with the same frame-rate-independent easing, so
 * it increases monotonically and never overshoots.
 *
 * Assumes the camera is not being moved by anything else while the spin runs.
 * Inertia left over from user input is cleared at the start, as the library does.
 *
 * @param camera - The orbit camera to move.
 * @param scene - The scene whose render loop drives the glide.
 * @param turns - Number of full turns to travel. Must be finite and `>= 0`.
 * @returns A promise that resolves once `alpha` equals its starting value plus `2π · turns`.
 */
export async function spinAround(
    camera: ArcRotateCamera,
    scene: SceneContext,
    turns: number
): Promise<void> {
    if (!Number.isFinite(turns) || turns < 0) {
        throw new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`);
    }

    const goalAlpha = camera.alpha + TwoPi * turns;

    camera.inertialAlphaOffset = 0;
    camera.inertialBetaOffset = 0;
    camera.inertialRadiusOffset = 0;
    camera.inertialPanningX = 0;
    camera.inertialPanningY = 0;

    await runFrameInterpolation(scene, (deltaSeconds) => {
        const t = expDampFactor(deltaSeconds, TimeConstant);
        camera.alpha = dampScalar(camera.alpha, goalAlpha, t);
        if (Math.abs(goalAlpha - camera.alpha) < ArrivalEpsilon) {
            camera.alpha = goalAlpha;
            return false;
        }
        return true;
    });
}
