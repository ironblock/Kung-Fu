import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.ts";

const R = 1000;
const DEG = Math.PI / 180;

/** Surface point at (lat, lon) in degrees, using the east/north convention the test is checking. */
function surfacePoint(latDeg: number, lonDeg: number) {
    const lat = latDeg * DEG;
    const lon = lonDeg * DEG;
    return { x: R * Math.cos(lat) * Math.cos(lon), y: -R * Math.cos(lat) * Math.sin(lon), z: R * Math.sin(lat) };
}

function dot(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** Vector from the camera's centre to a surface point. */
function fromCentre(cam: ReturnType<typeof createGeospatialCamera>, p: { x: number; y: number; z: number }) {
    const c = cam.center;
    return { x: p.x - c.x, y: p.y - c.y, z: p.z - c.z };
}

/** Unit view direction from the camera's eye toward its centre. */
function forward(cam: ReturnType<typeof createGeospatialCamera>) {
    const c = cam.center;
    const p = cam.position;
    const f = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const len = Math.hypot(f.x, f.y, f.z);
    return { x: f.x / len, y: f.y / len, z: f.z / len };
}

describe("centerOnLatLon", () => {
    it("places the centre on the sphere at the requested latitude and longitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 45, 30);
        const c = cam.center;
        expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 6);
        expect(Math.asin(c.z / R) / DEG).toBeCloseTo(45, 6);
        expect(Math.atan2(-c.y, c.x) / DEG).toBeCloseTo(30, 6);
    });

    it("keeps latitude 0, longitude 0 as the prime-meridian point a new camera starts on", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const before = { ...cam.center };
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(before.x, 6);
        expect(cam.center.y).toBeCloseTo(before.y, 6);
        expect(cam.center.z).toBeCloseTo(before.z, 6);
    });

    it("heading 90° (east) looks toward positive longitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 0, 0);
        // Zoom inside the full-pitch range (< 2R); at the default 4R pitch is forced to straight down.
        setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: Math.PI / 2, radius: 1500 });
        const f = forward(cam);
        expect(dot(f, fromCentre(cam, surfacePoint(0, 10)))).toBeGreaterThan(0);
        expect(dot(f, fromCentre(cam, surfacePoint(0, -10)))).toBeLessThan(0);
    });

    it("heading 0 (north) looks toward positive latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 20, 120);
        setGeospatialOrientation(cam, { yaw: 0, pitch: Math.PI / 2, radius: 1500 });
        const f = forward(cam);
        expect(dot(f, fromCentre(cam, surfacePoint(30, 120)))).toBeGreaterThan(0);
        expect(dot(f, fromCentre(cam, surfacePoint(10, 120)))).toBeLessThan(0);
    });

    it("keeps yaw, pitch and radius unchanged", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 0.7, pitch: 0.9, radius: 250 });
        centerOnLatLon(cam, -60, 170);
        expect(cam.yaw).toBeCloseTo(0.7, 9);
        expect(cam.pitch).toBeCloseTo(0.9, 9);
        expect(cam.radius).toBeCloseTo(250, 9);
    });

    it("accepts latitudes up to ±80 without pole clamping", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        for (const lat of [-80, 80]) {
            centerOnLatLon(cam, lat, 45);
            expect(Math.asin(cam.center.z / R) / DEG).toBeCloseTo(lat, 6);
        }
    });
});
