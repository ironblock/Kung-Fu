import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371;
const DEG = Math.PI / 180;

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

/** Unit view direction from the camera eye toward its centre. */
function lookDirection(camera: GeospatialCamera): { x: number; y: number; z: number } {
    const c = camera.center;
    const p = camera.position;
    const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const len = Math.hypot(d.x, d.y, d.z);
    return { x: d.x / len, y: d.y / len, z: d.z / len };
}

function dot(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** Derivative of the surface point with respect to longitude (east) and latitude (north), in degrees. */
function eastTangent(latDeg: number, lonDeg: number) {
    const lat = latDeg * DEG;
    const lon = lonDeg * DEG;
    return { x: -R * Math.cos(lat) * Math.sin(lon) * DEG, y: -R * Math.cos(lat) * Math.cos(lon) * DEG, z: 0 };
}

function northTangent(latDeg: number, lonDeg: number) {
    const lat = latDeg * DEG;
    const lon = lonDeg * DEG;
    return { x: -R * Math.sin(lat) * Math.cos(lon) * DEG, y: R * Math.sin(lat) * Math.sin(lon) * DEG, z: R * Math.cos(lat) * DEG };
}

describe("centerOnLatLon", () => {
    it("puts the centre at lat 0, lon 0 on the surface for a new camera", () => {
        const cam = makeCamera();
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(R, 6);
        expect(cam.center.y).toBeCloseTo(0, 6);
        expect(cam.center.z).toBeCloseTo(0, 6);
    });

    it("places the centre on the planet sphere for any point", () => {
        const cam = makeCamera();
        for (const [lat, lon] of [[51.5, -0.12], [-33.9, 151.2], [79.9, 179.9], [-80, -179], [12.3, 45.6]]) {
            centerOnLatLon(cam, lat, lon);
            const c = cam.center;
            expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 6);
        }
    });

    it("keeps yaw, pitch and radius unchanged", () => {
        const cam = makeCamera();
        setGeospatialOrientation(cam, { yaw: 1.1, pitch: 0.6, radius: 2000 });
        centerOnLatLon(cam, 40, -74);
        expect(cam.yaw).toBeCloseTo(1.1, 9);
        expect(cam.pitch).toBeCloseTo(0.6, 9);
        expect(cam.radius).toBeCloseTo(2000, 9);
    });

    it("has a heading of 90 degrees look toward increasing longitude", () => {
        const cam = makeCamera();
        setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: 0.5, radius: 1000 });
        for (const [lat, lon] of [[0, 0], [0, 30], [45, -100], [-60, 170], [70, -20]]) {
            centerOnLatLon(cam, lat, lon);
            expect(dot(lookDirection(cam), eastTangent(lat, lon))).toBeGreaterThan(0);
        }
    });

    it("has a heading of 0 degrees look toward increasing latitude (north)", () => {
        const cam = makeCamera();
        setGeospatialOrientation(cam, { yaw: 0, pitch: 0.5, radius: 1000 });
        for (const [lat, lon] of [[0, 0], [0, 30], [45, -100], [-60, 170], [70, -20]]) {
            centerOnLatLon(cam, lat, lon);
            expect(dot(lookDirection(cam), northTangent(lat, lon))).toBeGreaterThan(0);
        }
    });
});
