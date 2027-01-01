import { describe, expect, it } from "vitest";
import { computeLocalBasis, createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371;
const DEG = Math.PI / 180;

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

/** Ground point for lat/lon, computed by a throwaway camera so the result goes through centerOnLatLon. */
function groundPoint(latDeg: number, lonDeg: number): Vec3 {
    const cam = makeCamera();
    centerOnLatLon(cam, latDeg, lonDeg);
    return { ...cam.center };
}

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function normalize(v: Vec3): Vec3 {
    const l = Math.hypot(v.x, v.y, v.z);
    return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/** Unit vector from the camera's centre toward its eye, i.e. the view direction. */
function viewDirection(cam: GeospatialCamera): Vec3 {
    return normalize(sub(cam.center, cam.position));
}

describe("centerOnLatLon", () => {
    it("puts the centre on the sphere of the planet radius", () => {
        for (const [lat, lon] of [[0, 0], [45, -120], [-60, 75], [80, 10], [-80, 170]]) {
            const c = groundPoint(lat, lon);
            expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 6);
        }
    });

    it("maps latitude 0 longitude 0 to the point a new camera is centred on", () => {
        const cam = makeCamera();
        const before = { ...cam.center };
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(before.x, 6);
        expect(cam.center.y).toBeCloseTo(before.y, 6);
        expect(cam.center.z).toBeCloseTo(before.z, 6);
    });

    it("gives z = R·sin(lat) for latitudes within ±80°", () => {
        for (const lat of [-80, -30, 0, 30, 80]) {
            const c = groundPoint(lat, 25);
            expect(c.z).toBeCloseTo(R * Math.sin(lat * DEG), 6);
        }
    });

    it("moves east (positive longitude) in the camera's own east direction", () => {
        // Library's east vector at the origin point, taken from the library itself.
        const east: Vec3 = { x: 0, y: 0, z: 0 };
        const north: Vec3 = { x: 0, y: 0, z: 0 };
        const up: Vec3 = { x: 0, y: 0, z: 0 };
        computeLocalBasis({ x: R, y: 0, z: 0 }, east, north, up);

        const eastward = sub(groundPoint(0, 0.01), groundPoint(0, 0));
        expect(dot(normalize(eastward), normalize(east))).toBeGreaterThan(0.999);
    });

    it("heading 90° looks toward increasing longitude", () => {
        for (const [lat, lon] of [[0, 0], [45, -120], [-60, 75]]) {
            const cam = makeCamera();
            centerOnLatLon(cam, lat, lon);
            cam.radius = 20000;
            cam.pitch = 0.5;
            cam.yaw = Math.PI / 2;

            const view = viewDirection(cam);
            const geoUp = normalize(cam.center);
            // Horizontal part of the view direction, with the geocentric up removed.
            const horiz = normalize(sub(view, { x: geoUp.x * dot(view, geoUp), y: geoUp.y * dot(view, geoUp), z: geoUp.z * dot(view, geoUp) }));
            const toEast = sub(groundPoint(lat, lon + 0.01), groundPoint(lat, lon));
            expect(dot(horiz, normalize(toEast))).toBeGreaterThan(0.99);
        }
    });

    it("heading 0 looks toward increasing latitude", () => {
        for (const [lat, lon] of [[0, 0], [45, -120], [-60, 75]]) {
            const cam = makeCamera();
            centerOnLatLon(cam, lat, lon);
            cam.radius = 20000;
            cam.pitch = 0.5;
            cam.yaw = 0;

            const view = viewDirection(cam);
            const geoUp = normalize(cam.center);
            const horiz = normalize(sub(view, { x: geoUp.x * dot(view, geoUp), y: geoUp.y * dot(view, geoUp), z: geoUp.z * dot(view, geoUp) }));
            const toNorth = sub(groundPoint(lat + 0.01, lon), groundPoint(lat, lon));
            expect(dot(horiz, normalize(toNorth))).toBeGreaterThan(0.99);
        }
    });

    it("keeps zoom, heading and tilt", () => {
        const cam = makeCamera();
        cam.radius = 20000;
        cam.pitch = 0.7;
        cam.yaw = 1.1;
        const yaw = cam.yaw;
        const pitch = cam.pitch;
        const radius = cam.radius;

        centerOnLatLon(cam, 35, -80);

        expect(cam.yaw).toBeCloseTo(yaw, 9);
        expect(cam.pitch).toBeCloseTo(pitch, 9);
        expect(cam.radius).toBeCloseTo(radius, 6);
    });
});
