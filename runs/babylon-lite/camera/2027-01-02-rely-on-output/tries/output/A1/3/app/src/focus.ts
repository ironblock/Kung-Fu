import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an arc-rotate camera orbit `point`.
 *
 * Alpha, beta and radius are left unchanged, so the eye moves by the same
 * offset as the target (point - oldTarget) and the camera looks straight at
 * `point`. Only the target's components are written: the library's target is
 * an ObservableVec3 whose x/y/z setters mark the camera's world matrix dirty.
 * The target object itself must not be replaced, or that link would be lost.
 * The world matrix is computed lazily, so reading camera.worldMatrix right
 * after this call already reflects the new view.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
	// Copy the values so later changes to `point` do not affect the camera.
	const x = point.x;
	const y = point.y;
	const z = point.z;
	camera.target.x = x;
	camera.target.y = y;
	camera.target.z = z;
}
