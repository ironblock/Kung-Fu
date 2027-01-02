import { computeLocalBasis, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at `latitudeDeg` / `longitudeDeg`
 * on the planet's surface (a sphere of `camera.limits.planetRadius` centred at the origin).
 *
 * The camera's own east and north are used, so positive longitude is the camera's east and
 * positive latitude is its north, in both the left-handed and right-handed builds. Zoom
 * (`radius`), heading (`yaw`) and tilt (`pitch`) are left as they were.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
	const radius = camera.limits.planetRadius;

	// The point a new camera is centred on (latitude 0, longitude 0) and the library's own
	// east / north / up axes there. Taking the axes from the library keeps them matched to
	// its build (handedness) and to the direction its heading is measured from.
	const origin: Vec3 = { x: radius, y: 0, z: 0 };
	const east: Vec3 = { x: 0, y: 0, z: 0 };
	const north: Vec3 = { x: 0, y: 0, z: 0 };
	const up: Vec3 = { x: 0, y: 0, z: 0 };
	computeLocalBasis(origin, east, north, up);

	const lat = latitudeDeg * DEG_TO_RAD;
	const lon = longitudeDeg * DEG_TO_RAD;
	const cosLat = Math.cos(lat);
	const sinLat = Math.sin(lat);
	const cosLon = Math.cos(lon);
	const sinLon = Math.sin(lon);

	// Surface point: up at lon 0 rotated east by lon, then tilted north by lat.
	// Its longitude derivative is the camera's east and its latitude derivative is the camera's north.
	const ux = up.x * cosLat * cosLon + east.x * cosLat * sinLon + north.x * sinLat;
	const uy = up.y * cosLat * cosLon + east.y * cosLat * sinLon + north.y * sinLat;
	const uz = up.z * cosLat * cosLon + east.z * cosLat * sinLon + north.z * sinLat;

	camera.center = { x: radius * ux, y: radius * uy, z: radius * uz };
}
