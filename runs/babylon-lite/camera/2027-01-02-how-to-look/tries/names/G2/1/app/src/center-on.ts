import { computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";

type Vec3 = GeospatialCamera["center"];

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the globe camera's centre point to the surface point at the given latitude and longitude.
 *
 * Latitude is positive north and longitude positive east. Latitude 0, longitude 0 is the point a
 * newly created camera is centred on. The zoom (radius), heading (yaw) and tilt (pitch) are kept.
 *
 * East and north come from the library's own `computeLocalBasis` at that reference point, so the
 * result follows the library's east and north in whichever coordinate build is in use.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
	const radius = camera.limits.planetRadius;

	// The reference point a new camera is centred on: (planetRadius, 0, 0).
	const reference: Vec3 = { x: radius, y: 0, z: 0 };
	const up: Vec3 = { x: 0, y: 0, z: 0 };
	const east: Vec3 = { x: 0, y: 0, z: 0 };
	const north: Vec3 = { x: 0, y: 0, z: 0 };
	computeLocalBasis(reference, east, north, up);

	const lat = latitudeDeg * DEG_TO_RAD;
	const lon = longitudeDeg * DEG_TO_RAD;
	const cosLat = Math.cos(lat);
	const sinLat = Math.sin(lat);
	const cosLon = Math.cos(lon);
	const sinLon = Math.sin(lon);

	// Unit direction on the sphere: up at the reference, moved east by lon and north by lat.
	const eastWeight = cosLat * sinLon;
	const upWeight = cosLat * cosLon;
	const northWeight = sinLat;

	const center: Vec3 = {
		x: radius * (upWeight * up.x + eastWeight * east.x + northWeight * north.x),
		y: radius * (upWeight * up.y + eastWeight * east.y + northWeight * north.y),
		z: radius * (upWeight * up.z + eastWeight * east.z + northWeight * north.z),
	};

	// Passing only `center` keeps the current yaw, pitch and radius.
	setGeospatialOrientation(camera, { center });
}
