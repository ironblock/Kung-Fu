import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Re-centre an orbit camera on `point` without changing its angles or distance.
 *
 * The eye position is derived as `target + offset(alpha, beta, radius)`, so
 * moving `target` to `point` moves the eye by the same offset and keeps the
 * camera looking straight at `point`. Assigning to the target's components goes
 * through the camera's observable setters, which mark the world matrix dirty, so
 * reads made right after this call (worldMatrix, view matrix) are already up to date.
 * Later changes to alpha, beta or radius orbit around `point`, since it is now the target.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
	const target = camera.target;
	target.x = point.x;
	target.y = point.y;
	target.z = point.z;
}
