import { dampScalar, expDampFactor, runFrameInterpolation } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

const TwoPi = Math.PI * 2;

/** Smoothing time constant of the library's ArcRotateCamera transitions (its default). */
const InterpolationFactor = 0.1;

/**
 * Below this alpha distance the glide is considered arrived. The camera is then
 * set to the exact goal, so the final snap is far below anything visible.
 */
const ArrivalEpsilon = 1e-6;

/**
 * Glide the orbit camera around the model by `turns` full turns, in the direction
 * in which `alpha` grows. Distance, beta and target are left untouched.
 *
 * This does not use `interpolateArcRotateCamera`: that function moves alpha along
 * the shortest arc, so a goal of `start + 2π·turns` would either not move at all
 * (whole turns) or move backwards (e.g. 0.75 turns). Instead, alpha is damped
 * toward the unwrapped goal with the library's own easing primitives, using the
 * same factor the library uses for camera transitions, and the same frame driver.
 *
 * @param camera - The orbit camera to move.
 * @param scene - The scene whose render loop drives the glide.
 * @param turns - Number of full turns (`>= 0`).
 * @returns A promise that resolves once alpha equals its starting value plus `2π · turns`.
 */
export function spinAround(camera: ArcRotateCamera, scene: SceneContext, turns: number): Promise<void> {
	if (!Number.isFinite(turns) || turns < 0) {
		return Promise.reject(new RangeError(`spinAround: turns must be a finite number >= 0, got ${turns}`));
	}
	if (turns === 0) return Promise.resolve();

	const startAlpha = camera.alpha;
	const goalAlpha = startAlpha + TwoPi * turns;

	// An alpha limit clamps every write, so a goal outside the limits could never be
	// reached and the glide would never finish. Alpha moves monotonically from start
	// to goal, so checking both ends is enough.
	if (!isAlphaWithinLimits(camera, startAlpha) || !isAlphaWithinLimits(camera, goalAlpha)) {
		return Promise.reject(new RangeError("spinAround: the target alpha range lies outside the camera's alpha limits"));
	}

	clearInertia(camera);

	let first = true;
	const step = (deltaSeconds: number): boolean => {
		if (first) {
			first = false;
			clearInertia(camera);
		}
		const t = expDampFactor(deltaSeconds, InterpolationFactor);
		camera.alpha = dampScalar(camera.alpha, goalAlpha, t);
		if (Math.abs(goalAlpha - camera.alpha) < ArrivalEpsilon) {
			camera.alpha = goalAlpha;
			return false;
		}
		return true;
	};

	return runFrameInterpolation(scene, step);
}

/** Cancel pending user inertia so it cannot move the camera during the glide. */
function clearInertia(camera: ArcRotateCamera): void {
	camera.inertialAlphaOffset = 0;
	camera.inertialBetaOffset = 0;
	camera.inertialRadiusOffset = 0;
	camera.inertialPanningX = 0;
	camera.inertialPanningY = 0;
}

function isAlphaWithinLimits(camera: ArcRotateCamera, alpha: number): boolean {
	if (camera.lowerAlphaLimit !== undefined && alpha < camera.lowerAlphaLimit) return false;
	if (camera.upperAlphaLimit !== undefined && alpha > camera.upperAlphaLimit) return false;
	return true;
}
