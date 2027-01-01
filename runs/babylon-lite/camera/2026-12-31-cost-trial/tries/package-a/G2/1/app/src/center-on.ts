import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at the given latitude and
 * longitude (degrees) on the planet surface. Zoom (radius), heading (yaw) and
 * tilt (pitch) are left unchanged.
 *
 * East and north are taken from the camera's own tangent basis (the engine's
 * `computeLocalBasis`), so the result follows the engine's handedness: a camera
 * centred here with yaw π/2 looks toward increasing longitude.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
	const radius = camera.limits.planetRadius;

	// The reference meridian is the one a newly created camera is centred on:
	// latitude 0, longitude 0 lies at (radius, 0, 0).
	const east: Vec3 = { x: 0, y: 0, z: 0 };
	const north: Vec3 = { x: 0, y: 0, z: 0 };
	const up: Vec3 = { x: 0, y: 0, z: 0 };
	computeLocalBasis({ x: radius, y: 0, z: 0 }, east, north, up);

	const lat = latitudeDeg * DEG_TO_RAD;
	const lon = longitudeDeg * DEG_TO_RAD;
	const cosLat = Math.cos(lat);
	const sinLat = Math.sin(lat);
	const cosLon = Math.cos(lon);
	const sinLon = Math.sin(lon);

	// Point on the sphere: radius * (cosLat * (cosLon * up + sinLon * east) + sinLat * north).
	const center: Vec3 = {
		x: radius * (cosLat * (cosLon * up.x + sinLon * east.x) + sinLat * north.x),
		y: radius * (cosLat * (cosLon * up.y + sinLon * east.y) + sinLat * north.y),
		z: radius * (cosLat * (cosLon * up.z + sinLon * east.z) + sinLat * north.z),
	};

	// Omitting yaw, pitch and radius keeps them as they are.
	setGeospatialOrientation(camera, { center });
}
