import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371;
const DEG = Math.PI / 180;
const PITCH = 0.5;

function lookAt(cam: GeospatialCamera): Vec3 {
    return {
        x: (cam.center.x - cam.position.x) / cam.radius,
        y: (cam.center.y - cam.position.y) / cam.radius,
        z: (cam.center.z - cam.position.z) / cam.radius,
    };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/** The camera's own horizontal heading direction (yaw 0 = north, π/2 = east) at its current centre. */
function headingDir(cam: GeospatialCamera): Vec3 {
    const look = lookAt(cam);
    const up = { x: cam.center.x / R, y: cam.center.y / R, z: cam.center.z / R };
    const cosP = Math.cos(cam.pitch);
    const sinP = Math.sin(cam.pitch);
    // look = h*sinP - up*cosP  =>  h = (look + up*cosP)/sinP
    return {
        x: (look.x + up.x * cosP) / sinP,
        y: (look.y + up.y * cosP) / sinP,
        z: (look.z + up.z * cosP) / sinP,
    };
}

describe("centerOnLatLon", () => {
    it("keeps lat 0, lon 0 at the default centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const before = { ...cam.center };
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(before.x, 6);
        expect(cam.center.y).toBeCloseTo(before.y, 6);
        expect(cam.center.z).toBeCloseTo(before.z, 6);
    });

    it("places the centre on the sphere at the requested latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 45, 0);
        expect(Math.hypot(cam.center.x, cam.center.y, cam.center.z)).toBeCloseTo(R, 6);
        expect(cam.center.z).toBeCloseTo(R * Math.sin(45 * DEG), 6);
        expect(cam.center.x).toBeCloseTo(R * Math.cos(45 * DEG), 6);
    });

    it("moves north for positive latitude, with heading 0 looking north", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 0, pitch: PITCH, radius: R });
        const start = { ...cam.center };
        centerOnLatLon(cam, 10, 0);
        const delta = sub(cam.center, start);
        expect(dot(delta, headingDir(cam))).toBeGreaterThan(0);
    });

    it("moves east for positive longitude, with heading 90 looking east", () => {
        // Place the reference camera at its own lat 0, lon 0, heading east.
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: PITCH, radius: R });
        const east = headingDir(cam);
        const start = { ...cam.center };

        centerOnLatLon(cam, 0, 10);
        const delta = sub(cam.center, start);
        expect(dot(delta, east)).toBeGreaterThan(0);

        // And the camera is now looking toward positive longitudes from lat 0, lon 10:
        // its heading direction still matches the east direction at the new centre.
        expect(dot(headingDir(cam), east)).toBeGreaterThan(0.9);
    });

    it("keeps yaw, pitch and radius unchanged", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 1.2, pitch: 0.7, radius: 3000 });
        centerOnLatLon(cam, -35, 150);
        expect(cam.yaw).toBeCloseTo(1.2, 9);
        expect(cam.pitch).toBeCloseTo(0.7, 9);
        expect(cam.radius).toBeCloseTo(3000, 9);
    });

    it("keeps the centre on the sphere for latitudes from -80 to 80", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        for (const lat of [-80, -45, 0, 30, 80]) {
            for (const lon of [-180, -90, 0, 90, 179]) {
                centerOnLatLon(cam, lat, lon);
                expect(Math.hypot(cam.center.x, cam.center.y, cam.center.z)).toBeCloseTo(R, 6);
            }
        }
    });
});
