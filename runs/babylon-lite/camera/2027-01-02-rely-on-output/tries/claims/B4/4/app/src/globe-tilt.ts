import type { GeospatialCamera } from "@babylonjs/lite";

/**
 * Set the camera's pitch while keeping its zoom (radius), heading (yaw) and
 * centre point unchanged.
 *
 * `pitch` is in radians: 0 looks straight down at the ground, larger values
 * tilt toward the horizon.
 *
 * By default a GeospatialCamera caps pitch by its radius, forcing it toward
 * straight down as the camera zooms out. Setting `pitchDisabledRadiusScale`
 * to `null` removes that radius dependence, so the cap is `limits.pitchMax`
 * at every zoom. The tilt then holds when the app later moves the camera
 * nearer to or farther from the globe.
 *
 * The limits change takes effect on the next pitch write that changes the
 * stored value, which is the write below.
 */
export function tiltGlobeCamera(camera: GeospatialCamera, pitch: number): void {
    camera.limits.pitchDisabledRadiusScale = null;
    camera.pitch = pitch;
}
