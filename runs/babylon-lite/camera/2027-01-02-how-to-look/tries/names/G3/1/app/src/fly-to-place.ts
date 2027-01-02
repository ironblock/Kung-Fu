import { flyGeospatialCameraToAsync, normalizeRadians } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place { yaw: number; pitch: number; radius: number; center: { x: number; y: number; z: number } }

/** Tolerance for angles, in radians. Floating-point error in the flight is far below this. */
const ANGLE_TOLERANCE = 1e-6;
/** Tolerance for lengths, relative to the magnitude of the value compared. */
const RELATIVE_TOLERANCE = 1e-6;

/** True if two angles are the same direction, ignoring 2π wrapping. */
function anglesMatch(a: number, b: number): boolean {
	return Math.abs(normalizeRadians(a - b)) <= ANGLE_TOLERANCE;
}

/**
 * The library's flight promise carries no result and also resolves when a flight is
 * interrupted. A completed flight leaves the camera exactly at its target pose, while an
 * interrupted one leaves it partway, so comparing the final pose tells the two apart.
 */
function hasArrived(camera: GeospatialCamera, place: Place): boolean {
	if (!anglesMatch(camera.yaw, place.yaw)) return false;
	if (!anglesMatch(camera.pitch, place.pitch)) return false;

	const radiusTolerance = RELATIVE_TOLERANCE * Math.max(1, Math.abs(place.radius));
	if (Math.abs(camera.radius - place.radius) > radiusTolerance) return false;

	const c = camera.center;
	const p = place.center;
	const centerTolerance = RELATIVE_TOLERANCE * Math.max(1, Math.hypot(p.x, p.y, p.z));
	return Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) <= centerTolerance;
}

/**
 * Fly the geospatial camera to `place` over `durationMs`, driven by the scene's render loop.
 * Resolves `true` if the camera reached `place`, and `false` if the flight was stopped first
 * (by another fly-to or by user input). Never rejects.
 */
export async function flyToPlace(
	camera: GeospatialCamera,
	scene: SceneContext,
	place: Place,
	durationMs: number,
): Promise<boolean> {
	try {
		await flyGeospatialCameraToAsync(camera, scene, {
			yaw: place.yaw,
			pitch: place.pitch,
			radius: place.radius,
			center: place.center,
			durationMs,
		});
		return hasArrived(camera, place);
	} catch {
		return false;
	}
}
