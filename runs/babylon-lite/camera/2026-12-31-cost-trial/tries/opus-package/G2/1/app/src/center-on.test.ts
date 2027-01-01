import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.ts";

const R = 6_378_137;
const D = Math.PI / 180;

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}
function len(a: Vec3): number {
    return Math.hypot(a.x, a.y, a.z);
}
function unit(a: Vec3): Vec3 {
    const l = len(a);
    return { x: a.x / l, y: a.y / l, z: a.z / l };
}

/** Ground point the function would centre on, read back from a fresh camera. */
function groundPoint(lat: number, lon: number): Vec3 {
    const c = createGeospatialCamera({ planetRadius: R });
    centerOnLatLon(c, lat, lon);
    return { ...c.center };
}

/** Unit horizontal part of the camera's viewing direction (look vector minus its vertical part). */
function horizontalLook(camera: GeospatialCamera): Vec3 {
    const look = unit(sub(camera.center, camera.position));
    const up = unit(camera.center);
    const v = dot(look, up);
    return unit({ x: look.x - up.x * v, y: look.y - up.y * v, z: look.z - up.z * v });
}

function tiltedCamera(yaw: number): GeospatialCamera {
    const camera = createGeospatialCamera({ planetRadius: R });
    camera.radius = R * 0.05;
    camera.pitch = Math.PI / 4;
    camera.yaw = yaw;
    return camera;
}

describe("centerOnLatLon", () => {
    it("lat 0, lon 0 is the new camera's centre", () => {
        const fresh = createGeospatialCamera({ planetRadius: R });
        const p = groundPoint(0, 0);
        expect(p.x).toBeCloseTo(fresh.center.x, 3);
        expect(p.y).toBeCloseTo(fresh.center.y, 3);
        expect(p.z).toBeCloseTo(fresh.center.z, 3);
    });

    it("puts the centre on the planet surface at the right latitude", () => {
        for (const [lat, lon] of [[51.5, -0.12], [-33.9, 151.2], [80, 179], [-80, -179], [0, 90]]) {
            const p = groundPoint(lat, lon);
            expect(len(p) / R).toBeCloseTo(1, 9);
            // World north is +Z for the geospatial camera in both handedness builds.
            expect(Math.asin(p.z / R) / D).toBeCloseTo(lat, 9);
        }
    });

    it("keeps yaw, pitch and radius, and moves the camera with the centre", () => {
        const camera = tiltedCamera(1.2);
        const before = { yaw: camera.yaw, pitch: camera.pitch, radius: camera.radius };
        centerOnLatLon(camera, 35.68, 139.69);
        expect(camera.yaw).toBe(before.yaw);
        expect(camera.pitch).toBe(before.pitch);
        expect(camera.radius).toBe(before.radius);
        expect(len(sub(camera.position, camera.center))).toBeCloseTo(before.radius, 3);
        const target = groundPoint(35.68, 139.69);
        expect(len(sub(camera.center, target))).toBeLessThan(1e-6);
    });

    for (const [lat, lon] of [[0, 0], [45, 30], [-60, -120], [75, 170]]) {
        it(`heading 90° looks toward greater longitude, 0° toward greater latitude (at ${lat}, ${lon})`, () => {
            const here = groundPoint(lat, lon);
            const towardEast = unit(sub(groundPoint(lat, lon + 0.01), here));
            const towardNorth = unit(sub(groundPoint(lat + 0.01, lon), here));

            const east = tiltedCamera(Math.PI / 2);
            centerOnLatLon(east, lat, lon);
            expect(dot(horizontalLook(east), towardEast)).toBeGreaterThan(0.999);

            const north = tiltedCamera(0);
            centerOnLatLon(north, lat, lon);
            expect(dot(horizontalLook(north), towardNorth)).toBeGreaterThan(0.999);
        });
    }
});
