import {
    createGeospatialCamera,
    setGeospatialOrientation,
    type GeospatialCamera,
    type Vec3,
} from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/** Pitch used by the probe camera when reading its horizontal directions. Well below the pitch limit. */
const PROBE_PITCH = 0.5;

/**
 * The camera's own east and north unit vectors at the reference point (planetRadius, 0, 0),
 * where a newly created camera is centred. They are read from the camera's own orientation
 * maths through a throwaway probe camera, so they match the camera's handedness whichever
 * build of the library is bundled (the default build is left-handed, the `babylon-lite-rh`
 * build is right-handed, and they disagree on the sign of east).
 */
function referenceEastNorth(planetRadius: number): { east: Vec3; north: Vec3 } {
    const probe = createGeospatialCamera({ planetRadius });
    const center: Vec3 = { x: planetRadius, y: 0, z: 0 };
    const up: Vec3 = { x: 1, y: 0, z: 0 };
    const cosP = Math.cos(PROBE_PITCH);
    const sinP = Math.sin(PROBE_PITCH);

    // With yaw = 0 the look direction is h*sinP - up*cosP, where h is the heading direction
    // (north for yaw 0, east for yaw π/2). Recover h from the probe's position.
    const horizontal = (yaw: number): Vec3 => {
        setGeospatialOrientation(probe, { center, yaw, pitch: PROBE_PITCH, radius: planetRadius });
        const lookX = (center.x - probe.position.x) / planetRadius;
        const lookY = (center.y - probe.position.y) / planetRadius;
        const lookZ = (center.z - probe.position.z) / planetRadius;
        return {
            x: (lookX + up.x * cosP) / sinP,
            y: (lookY + up.y * cosP) / sinP,
            z: (lookZ + up.z * cosP) / sinP,
        };
    };

    return { east: horizontal(Math.PI / 2), north: horizontal(0) };
}

/**
 * Move the camera's centre point to the ground point at the given latitude and longitude
 * on the planet surface (a sphere of the camera's planet radius, centred at the origin).
 *
 * Zoom (radius), heading (yaw) and tilt (pitch) are left unchanged.
 * Latitude is positive north, longitude is positive east, measured in the camera's own
 * north and east directions. Latitude 0, longitude 0 is the point a new camera is centred on.
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
    const radius = camera.limits.planetRadius;
    const { east, north } = referenceEastNorth(radius);

    const lat = latitudeDeg * DEG_TO_RAD;
    const lon = longitudeDeg * DEG_TO_RAD;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const cosLon = Math.cos(lon);
    const sinLon = Math.sin(lon);

    // Point = R * (cosLat*cosLon * X + cosLat*sinLon * E + sinLat * N), X = reference point direction.
    const a = cosLat * cosLon;
    const b = cosLat * sinLon;
    const c = sinLat;
    const centre: Vec3 = {
        x: radius * (a * 1 + b * east.x + c * north.x),
        y: radius * (a * 0 + b * east.y + c * north.y),
        z: radius * (a * 0 + b * east.z + c * north.z),
    };

    // Only the centre changes; yaw, pitch and radius keep their values.
    setGeospatialOrientation(camera, { center: centre });
}
