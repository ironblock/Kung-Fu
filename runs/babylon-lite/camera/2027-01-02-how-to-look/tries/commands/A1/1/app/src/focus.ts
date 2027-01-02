import type { ArcRotateCamera } from "@babylonjs/lite";

/**
 * Make an orbit camera orbit `point` instead of its current target.
 *
 * The angles and radius are left alone, so the eye moves by the same offset
 * the target moved by, and the camera looks straight at `point`.
 */
export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void {
	// Assign the components one at a time. `camera.target` is an ObservableVec3
	// whose setters mark the camera's world matrix dirty; replacing the object
	// would drop that link. The world matrix is recomputed lazily, so a read
	// right after this call already sees the new view.
	camera.target.x = point.x;
	camera.target.y = point.y;
	camera.target.z = point.z;

	// Pan momentum is applied to the target on every frame, so clear it here;
	// otherwise the camera would drift off `point` after this call.
	camera.inertialPanningX = 0;
	camera.inertialPanningY = 0;
}
