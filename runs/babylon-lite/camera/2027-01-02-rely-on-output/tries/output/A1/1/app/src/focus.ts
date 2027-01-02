import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera turn around `point`.
 *
 * The eye position is `target + radius * (angles)`, so moving the target by
 * (point - oldTarget) moves the eye by the same offset. Angles and radius are
 * left untouched, and the camera looks straight at `point`.
 *
 * `target.set` marks the camera's world matrix dirty. The view matrix is
 * recomputed lazily on read, so the new pose is visible in the same frame.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
	// Pending panning inertia is added to the target every frame by the controls.
	// Clear it so the pivot stays on `point` after this call.
	camera.inertialPanningX = 0;
	camera.inertialPanningY = 0;
	camera.target.set(point.x, point.y, point.z);
}
