import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera orbit `point` instead of its current target.
 *
 * Alpha, beta and radius are left alone, so the eye moves by the same offset as
 * the target does (old target -> `point`) and the camera looks straight at `point`.
 *
 * The target is written component by component through the existing
 * `ObservableVec3`, which marks the camera's world matrix dirty. The matrix is
 * rebuilt lazily on the next read, so code that runs right after this call sees
 * the new pose. The target object itself is never replaced, because its dirty
 * hook is bound to the camera.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
	// Pan momentum from the controls moves `target` every frame while these are non-zero.
	// Clear them so the camera keeps orbiting `point` after this call.
	camera.inertialPanningX = 0;
	camera.inertialPanningY = 0;

	const { x, y, z } = point;
	camera.target.x = x;
	camera.target.y = y;
	camera.target.z = z;
}
