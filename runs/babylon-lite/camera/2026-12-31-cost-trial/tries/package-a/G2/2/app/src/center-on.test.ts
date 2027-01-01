import { describe, expect, it } from "vitest";
import { computeLocalBasis, createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371;
const DEG = Math.PI / 180;

function basisAt(p: Vec3) {
    const east: Vec3 = { x: 0, y: 0, z: 0 };
    const north: Vec3 = { x: 0, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 0, z: 0 };
    computeLocalBasis(p, east, north, up);
    return { east, north, up };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function norm(a: Vec3): Vec3 {
    const l = Math.hypot(a.x, a.y, a.z);
    return { x: a.x / l, y: a.y / l, z: a.z / l };
}

/** Unit horizontal look direction of the camera (from eye towards its centre). */
function lookDir(cam: GeospatialCamera): Vec3 {
    return norm(sub(cam.center, cam.position));
}

describe("centerOnLatLon", () => {
    it("keeps the default centre at lat 0, lon 0", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(R, 6);
        expect(cam.center.y).toBeCloseTo(0, 6);
        expect(cam.center.z).toBeCloseTo(0, 6);
    });

    it("places the centre on the planet surface", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        for (const [lat, lon] of [[-80, -170], [-33.5, 151.2], [0, 90], [45, -122.4], [80, 179.9]]) {
            centerOnLatLon(cam, lat, lon);
            const c = cam.center;
            expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 6);
        }
    });

    it("uses the camera's own north and east for latitude and longitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const { east, north, up } = basisAt({ x: R, y: 0, z: 0 });
        for (const [lat, lon] of [[20, 30], [-60, 100], [70, -45]]) {
            centerOnLatLon(cam, lat, lon);
            const c = cam.center;
            expect(dot(c, north) / R).toBeCloseTo(Math.sin(lat * DEG), 6);
            expect(dot(c, east) / R).toBeCloseTo(Math.cos(lat * DEG) * Math.sin(lon * DEG), 6);
            expect(dot(c, up) / R).toBeCloseTo(Math.cos(lat * DEG) * Math.cos(lon * DEG), 6);
        }
    });

    it("heading 90 (east) from the default centre looks toward positive longitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const { east } = basisAt({ x: R, y: 0, z: 0 });
        // Pitch π/2 is looking at the horizon (pitch 0 looks straight down).
        setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: Math.PI / 2, radius: 1000 });
        // Looking east from the default centre: the look direction lies along the camera's east.
        expect(dot(lookDir(cam), east)).toBeGreaterThan(0.99);

        // Moving the centre to lon +10 must move it east, i.e. towards the look direction.
        centerOnLatLon(cam, 0, 10);
        expect(dot(sub(cam.center, { x: R, y: 0, z: 0 }), east)).toBeGreaterThan(0);
    });

    it("heading 0 (north) from the default centre looks toward positive latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const { north } = basisAt({ x: R, y: 0, z: 0 });
        setGeospatialOrientation(cam, { yaw: 0, pitch: Math.PI / 2, radius: 1000 });
        expect(dot(lookDir(cam), north)).toBeGreaterThan(0.99);

        centerOnLatLon(cam, 10, 0);
        expect(dot(cam.center, north)).toBeGreaterThan(0);
    });

    it("moves east from a non-default centre when the longitude increases", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 30, 40);
        // `cam.center` is a live object that the camera mutates, so take a copy.
        const before = { ...cam.center };
        const east = basisAt(before).east;
        centerOnLatLon(cam, 30, 50);
        expect(dot(sub(cam.center, before), east)).toBeGreaterThan(0);
    });

    it("keeps zoom, heading and tilt unchanged", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 1.1, pitch: 0.4, radius: 2 * R });
        centerOnLatLon(cam, -45, 120);
        expect(cam.radius).toBeCloseTo(2 * R, 6);
        expect(cam.yaw).toBeCloseTo(1.1, 9);
        expect(cam.pitch).toBeCloseTo(0.4, 9);
    });
});
