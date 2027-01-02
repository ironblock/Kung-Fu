import type { GeospatialCamera } from "@babylonjs/lite";

const DEG_TO_RAD = Math.PI / 180;

/**
 * Move the camera's centre point to the ground point at `latitudeDeg` / `longitudeDeg`
 * on the planet surface (a sphere of `camera.limits.planetRadius`, centred at the origin).
 *
 * The point is written in the library's own frame (left-handed build, see
 * `computeLocalBasis` in `@babylonjs/lite`): `up` is the geocentric normal, north is +Z
 * at the equator, and east = up × (0,0,1). Along the surface that gives
 *   p(φ, λ) = R · (cos φ · cos λ, −cos φ · sin λ, sin φ)
 * with φ the latitude and λ the longitude, so (0°, 0°) is (R, 0, 0) and positive
 * longitude runs toward −Y at the equator.
 *
 * Assigning `center` keeps the camera's yaw (heading), pitch (tilt) and radius (zoom).
 */
export function centerOnLatLon(camera: GeospatialCamera, latitudeDeg: number, longitudeDeg: number): void {
  const radius = camera.limits.planetRadius;
  const lat = latitudeDeg * DEG_TO_RAD;
  const lon = longitudeDeg * DEG_TO_RAD;
  const cosLat = Math.cos(lat);

  camera.center = {
    x: radius * cosLat * Math.cos(lon),
    y: -radius * cosLat * Math.sin(lon),
    z: radius * Math.sin(lat),
  };
}
