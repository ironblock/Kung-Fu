import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371000;
const DEG = Math.PI / 180;
const DELTA = 0.01 * DEG;

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** Unit view direction from the eye to the centre. */
function forward(cam: GeospatialCamera): Vec3 {
    const d = sub(cam.center, cam.position);
    const len = Math.hypot(d.x, d.y, d.z);
    return { x: d.x / len, y: d.y / len, z: d.z / len };
}

/** Surface point for a lat/lon, using a scratch camera and the function under test. */
function surfacePoint(latDeg: number, lonDeg: number): Vec3 {
    const probe = makeCamera();
    centerOnLatLon(probe, latDeg, lonDeg);
    return { ...probe.center };
}

describe("centerOnLatLon", () => {
    it("leaves a new camera where it already is at latitude 0, longitude 0", () => {
        const cam = makeCamera();
        const before = { ...cam.center };
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(before.x, 3);
        expect(cam.center.y).toBeCloseTo(before.y, 3);
        expect(cam.center.z).toBeCloseTo(before.z, 3);
    });

    it("puts the centre on the planet surface", () => {
        const cam = makeCamera();
        for (const [lat, lon] of [[0, 0], [45, 120], [-60, -75], [80, 179], [-80, -179.5]]) {
            centerOnLatLon(cam, lat, lon);
            expect(Math.hypot(cam.center.x, cam.center.y, cam.center.z)).toBeCloseTo(R, 0);
        }
    });

    it("moves latitude toward +Z for northern points", () => {
        const cam = makeCamera();
        centerOnLatLon(cam, 30, 0);
        expect(cam.center.z / R).toBeCloseTo(Math.sin(30 * DEG), 9);
        centerOnLatLon(cam, -45, 60);
        expect(cam.center.z / R).toBeCloseTo(Math.sin(-45 * DEG), 9);
    });

    it("keeps zoom (radius), heading (yaw) and tilt (pitch)", () => {
        const cam = makeCamera();
        cam.radius = 2_000_000;
        cam.yaw = 0.7;
        cam.pitch = 1.1;
        centerOnLatLon(cam, 25, -40);
        expect(cam.radius).toBeCloseTo(2_000_000, 3);
        expect(cam.yaw).toBeCloseTo(0.7, 9);
        expect(cam.pitch).toBeCloseTo(1.1, 9);
    });

    it("with heading 0 (north) the view points toward increasing latitude", () => {
        const cam = makeCamera();
        centerOnLatLon(cam, 20, 35);
        cam.yaw = 0;
        cam.pitch = Math.PI / 2; // horizon
        const f = forward(cam);
        const north = sub(surfacePoint(20 + 0.01, 35), surfacePoint(20, 35));
        expect(dot(f, north)).toBeGreaterThan(0);
    });

    it("with heading 90° (east) the view points toward increasing longitude", () => {
        const cases: Array<[number, number]> = [[0, 0], [20, 35], [-50, -120], [70, 10]];
        for (const [lat, lon] of cases) {
            const cam = makeCamera();
            centerOnLatLon(cam, lat, lon);
            cam.yaw = Math.PI / 2;
            cam.pitch = Math.PI / 2;
            const f = forward(cam);
            const eastward = sub(surfacePoint(lat, lon + 0.01), surfacePoint(lat, lon));
            const westward = sub(surfacePoint(lat, lon - 0.01), surfacePoint(lat, lon));
            expect(dot(f, eastward)).toBeGreaterThan(0);
            expect(dot(f, westward)).toBeLessThan(0);
        }
    });

    it("at latitude 0, longitude 0 with heading 90° looks toward positive longitude", () => {
        const cam = makeCamera();
        centerOnLatLon(cam, 0, 0);
        cam.yaw = Math.PI / 2;
        cam.pitch = Math.PI / 2;
        const f = forward(cam);
        const eastward = sub(surfacePoint(0, DELTA / DEG), surfacePoint(0, 0));
        expect(dot(f, eastward)).toBeGreaterThan(0.99);
    });
});
