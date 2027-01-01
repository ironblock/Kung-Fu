import { describe, expect, it } from "vitest";
import {
    computeLocalBasis,
    createGeospatialCamera,
    setGeospatialOrientation,
} from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.ts";

const R = 6371;
const DEG = Math.PI / 180;

function len(v: Vec3): number {
    return Math.hypot(v.x, v.y, v.z);
}

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** Unit view direction of the camera, from its eye toward its centre. */
function lookDir(cam: GeospatialCamera): Vec3 {
    const d = sub(cam.center, cam.position);
    const l = len(d);
    return { x: d.x / l, y: d.y / l, z: d.z / l };
}

/** The library's own east and north at a point on the globe. */
function libraryFrame(p: Vec3): { east: Vec3; north: Vec3; up: Vec3 } {
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(p, east, north, up);
    return { east, north, up };
}

function latOf(p: Vec3): number {
    return Math.asin(p.z / len(p)) / DEG;
}

describe("centerOnLatLon", () => {
    it("leaves a new camera at (R, 0, 0) for lat 0, lon 0 and keeps zoom/heading/tilt", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const yaw = cam.yaw;
        const pitch = cam.pitch;
        const radius = cam.radius;

        centerOnLatLon(cam, 0, 0);

        expect(cam.center.x).toBeCloseTo(R, 6);
        expect(cam.center.y).toBeCloseTo(0, 6);
        expect(cam.center.z).toBeCloseTo(0, 6);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.pitch).toBeCloseTo(pitch, 12);
        expect(cam.radius).toBeCloseTo(radius, 6);
    });

    it("puts the centre on the planet surface and at the requested latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        for (const lat of [-80, -45, -10, 0, 10, 45, 80]) {
            for (const lon of [-180, -90, -1, 0, 37, 90, 179]) {
                centerOnLatLon(cam, lat, lon);
                expect(len(cam.center)).toBeCloseTo(R, 6);
                expect(latOf(cam.center)).toBeCloseTo(lat, 6);
            }
        }
    });

    it("moves north (+Z in this library) for increasing latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 10, 30);
        const a = { ...cam.center };
        centerOnLatLon(cam, 11, 30);
        const b = cam.center;
        expect(b.z).toBeGreaterThan(a.z);
    });

    it("places positive longitudes on the camera's east, at any latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        for (const lat of [-80, -30, 0, 30, 80]) {
            for (const lon of [-150, -60, 0, 45, 120]) {
                centerOnLatLon(cam, lat, lon);
                const c = { ...cam.center };
                const { east } = libraryFrame(c);
                // A point 0.5 degrees further east, on the same latitude.
                const probe = createGeospatialCamera({ planetRadius: R });
                centerOnLatLon(probe, lat, lon + 0.5);
                const step = sub(probe.center, c);
                expect(dot(step, east)).toBeGreaterThan(0);
            }
        }
    });

    it("looks toward positive longitude with heading 90 degrees (east)", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        // Pitch is only free at radius <= 2R, so set the radius first.
        setGeospatialOrientation(cam, { radius: 1.5 * R, pitch: 0.5, yaw: Math.PI / 2 });

        // At pitch p the horizontal part of the look direction has length sin(p),
        // so its projection on east is sin(p) and on north is 0.
        const expectedEast = Math.sin(0.5);

        centerOnLatLon(cam, 0, 0);
        const { east, north } = libraryFrame({ ...cam.center });
        expect(dot(lookDir(cam), east)).toBeCloseTo(expectedEast, 6);
        expect(dot(lookDir(cam), north)).toBeCloseTo(0, 6);

        centerOnLatLon(cam, 50, 100);
        const frame = libraryFrame({ ...cam.center });
        expect(dot(lookDir(cam), frame.east)).toBeCloseTo(expectedEast, 6);
        expect(dot(lookDir(cam), frame.north)).toBeCloseTo(0, 6);
    });

    it("keeps yaw, pitch and radius across the move", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { radius: 2.5 * R, pitch: 0.7, yaw: -1.2 });
        const yaw = cam.yaw;
        const pitch = cam.pitch;
        const radius = cam.radius;

        centerOnLatLon(cam, -60, 140);

        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.pitch).toBeCloseTo(pitch, 12);
        expect(cam.radius).toBeCloseTo(radius, 6);
        expect(len(sub(cam.position, cam.center))).toBeCloseTo(radius, 6);
    });

    it("works for a full sweep of lat/lon inside the accepted latitude range", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        for (let lat = -80; lat <= 80; lat += 10) {
            for (let lon = -180; lon <= 180; lon += 15) {
                centerOnLatLon(cam, lat, lon);
                expect(len(cam.center)).toBeCloseTo(R, 6);
                expect(latOf(cam.center)).toBeCloseTo(lat, 6);
            }
        }
    });
});
