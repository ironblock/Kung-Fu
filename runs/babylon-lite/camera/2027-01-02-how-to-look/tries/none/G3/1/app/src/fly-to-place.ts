import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place { yaw: number; pitch: number; radius: number; center: { x: number; y: number; z: number } }

const TWO_PI = Math.PI * 2;
/** Angular tolerance (radians) for yaw and pitch when deciding the camera has reached a place. */
const ANGLE_TOLERANCE = 1e-6;
/** Relative tolerance for radius and centre, scaled by the magnitude of the target. */
const RELATIVE_TOLERANCE = 1e-6;

/** Shortest angular distance between two angles, in radians. */
function angularDistance(a: number, b: number): number {
	const d = Math.abs(a - b) % TWO_PI;
	return Math.min(d, TWO_PI - d);
}

/**
 * True when the camera's current state matches `place`. Called only after the library
 * promise has settled. The library resolves that promise both when a flight completes and
 * when it is cancelled, so a match here means the camera is at the place, and that is
 * what the caller asked for. Any mismatch (including NaN) means the flight did not arrive.
 */
function hasArrived(camera: GeospatialCamera, place: Place): boolean {
	const c = place.center;
	const cc = camera.center;
	const centerScale = Math.max(1, Math.hypot(c.x, c.y, c.z));
	const centerError = Math.hypot(cc.x - c.x, cc.y - c.y, cc.z - c.z);
	return angularDistance(camera.yaw, place.yaw) <= ANGLE_TOLERANCE
		&& angularDistance(camera.pitch, place.pitch) <= ANGLE_TOLERANCE
		&& Math.abs(camera.radius - place.radius) <= RELATIVE_TOLERANCE * Math.max(1, Math.abs(place.radius))
		&& centerError <= RELATIVE_TOLERANCE * centerScale;
}

/**
 * Fly `camera` smoothly to `place` over about `durationMs`, driven by the scene's render loop.
 *
 * Resolves `true` if the camera arrived at `place`, and `false` if the flight was stopped
 * before it got there (another fly-to started from here or elsewhere, or user input
 * interrupted it). Never rejects.
 *
 * Known limit: the library does not report why a flight ended. If a different flight lands
 * on exactly the same place in the same frame as the interruption, this resolves `true`.
 */
export function flyToPlace(camera: GeospatialCamera, scene: SceneContext, place: Place, durationMs: number): Promise<boolean> {
	// A non-finite duration would never reach the end of the flight, so the promise would never settle.
	const duration = Number.isFinite(durationMs) ? Math.max(0, durationMs) : 0;
	let flight: Promise<void>;
	try {
		flight = flyGeospatialCameraToAsync(camera, scene, {
			yaw: place.yaw,
			pitch: place.pitch,
			radius: place.radius,
			center: { x: place.center.x, y: place.center.y, z: place.center.z },
			durationMs: duration,
		});
	} catch {
		return Promise.resolve(false);
	}
	return flight.then(
		() => {
			try {
				return hasArrived(camera, place);
			} catch {
				return false;
			}
		},
		() => false,
	);
}
