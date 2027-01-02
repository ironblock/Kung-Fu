import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera orbit `point` instead of its current target.
 *
 * The camera keeps its alpha, beta and radius, so its eye moves by the same
 * offset as the target (old centre -> point) and the view direction stays the
 * same apart from the new centre. Writing the target's x/y/z goes through the
 * library's ObservableVec3 setters, which mark the camera's world matrix dirty,
 * so the new pose is visible on the next read in the same frame. Alpha, beta
 * and radius are not written, so any orbit limits are not re-clamped here.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
	// Assign the target's components rather than replacing `camera.target`:
	// the library's dirty-tracking hook is bound to the existing target object.
	camera.target.x = point.x;
	camera.target.y = point.y;
	camera.target.z = point.z;
}
