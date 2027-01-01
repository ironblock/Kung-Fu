import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { dampScalar, expDampFactor, runFrameInterpolation } from "@babylonjs/lite";

const TWO_PI = Math.PI * 2;

// Same default time constant as the library's interpolateArcRotateCamera (0.1 s).
const SMOOTHING_SECONDS = 0.1;

// Once the remaining alpha distance is below this, the camera snaps onto the goal.
// The snap moves it by less than this amount (about 6e-5 degrees).
const SNAP_EPSILON = 1e-6;

/**
 * Glide an ArcRotate camera around its target by `turns` full turns, always
 * in the direction in which `alpha` grows. Distance, beta and target are left
 * alone. The promise resolves once alpha reaches `startAlpha + 2π·turns`.
 *
 * The motion uses the library's damping (`expDampFactor` + `dampScalar`, the
 * same formula `interpolateArcRotateCamera` uses). It does not call
 * `interpolateArcRotateCamera` itself, because that function moves along the
 * shortest arc, so any goal that is a whole number of turns away resolves
 * without moving at all.
 *
 * Rejects if the camera is moved by anything else while the spin runs.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
	if (!Number.isFinite(turns) || turns < 0) {
		return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
	}
	if (camera.lowerAlphaLimit !== undefined || camera.upperAlphaLimit !== undefined) {
		// Alpha limits would clamp every write, so the camera could never reach the goal.
		return Promise.reject(new Error("spinAround: the camera has alpha limits, so it cannot make a full turn."));
	}

	const startAlpha = camera.alpha;
	// Unwrapped goal: the camera's alpha setter stores the raw value, so this is
	// the exact final value that the promise promises.
	const goalAlpha = startAlpha + TWO_PI * turns;

	// The alpha value we last wrote. Unwrapped on purpose, so the
	// camera's continuous progress is never wrapped to [0, 2π).
	let alpha = startAlpha;

	// Pose as we last left it. Anything else that changes it interrupts the spin.
	let lastBeta = camera.beta;
	let lastRadius = camera.radius;
	let lastTargetX = camera.target.x;
	let lastTargetY = camera.target.y;
	let lastTargetZ = camera.target.z;
	let lastAlpha = startAlpha;

	let first = true;

	return runFrameInterpolation(scene, (deltaSeconds) => {
		if (first) {
			first = false;
			// Drop leftover inertia, as the library's interpolation does, so it
			// cannot add to the spin.
			camera.inertialAlphaOffset = 0;
			camera.inertialBetaOffset = 0;
			camera.inertialRadiusOffset = 0;
			camera.inertialPanningX = 0;
			camera.inertialPanningY = 0;
		}

		if (
			camera.alpha !== lastAlpha ||
			camera.beta !== lastBeta ||
			camera.radius !== lastRadius ||
			camera.target.x !== lastTargetX ||
			camera.target.y !== lastTargetY ||
			camera.target.z !== lastTargetZ
		) {
			throw new Error("spinAround: the camera was moved by something else during the spin.");
		}

		if (Math.abs(goalAlpha - alpha) < SNAP_EPSILON) {
			alpha = goalAlpha;
			camera.alpha = goalAlpha;
			return false;
		}

		alpha = dampScalar(alpha, goalAlpha, expDampFactor(deltaSeconds, SMOOTHING_SECONDS));
		camera.alpha = alpha;

		lastAlpha = camera.alpha;
		lastBeta = camera.beta;
		lastRadius = camera.radius;
		lastTargetX = camera.target.x;
		lastTargetY = camera.target.y;
		lastTargetZ = camera.target.z;
		return true;
	});
}
