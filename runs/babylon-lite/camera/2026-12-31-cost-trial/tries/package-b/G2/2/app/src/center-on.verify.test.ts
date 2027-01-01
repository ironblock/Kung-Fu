import { describe, expect, it } from "vitest";
import { computeLocalBasis, createGeospatialCamera } from "@babylonjs/lite";
import type { Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.ts";

const R = 6371;
const D = Math.PI / 180;
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = (a: Vec3) => Math.hypot(a.x, a.y, a.z);
const unit = (a: Vec3): Vec3 => ({ x: a.x / norm(a), y: a.y / norm(a), z: a.z / norm(a) });
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const basis = (p: Vec3) => {
    const e = { x: 0, y: 0, z: 0 }, n = { x: 0, y: 0, z: 0 }, u = { x: 0, y: 0, z: 0 };
    computeLocalBasis(p, e, n, u);
    return { east: e, north: n, up: u };
};
// Ground point as a function of lat/lon, via the public API.
function pointOf(lat: number, lon: number): Vec3 {
    const cam = createGeospatialCamera({ planetRadius: R });
    centerOnLatLon(cam, lat, lon);
    return { ...cam.center };
}

describe("centerOnLatLon", () => {
    it("reports the build and origin frame", () => {
        const b = basis({ x: 1, y: 0, z: 0 });
        console.log("origin east", b.east, "north", b.north);
    });

    it("lat 0 lon 0 is the new-camera centre and keeps yaw/pitch/radius", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.radius = 1.5 * R; cam.pitch = 0.6; cam.yaw = 1.1;
        const before = { yaw: cam.yaw, pitch: cam.pitch, radius: cam.radius };
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(R, 6);
        expect(cam.center.y).toBeCloseTo(0, 6);
        expect(cam.center.z).toBeCloseTo(0, 6);
        expect(cam.yaw).toBeCloseTo(before.yaw, 9);
        expect(cam.pitch).toBeCloseTo(before.pitch, 9);
        expect(cam.radius).toBeCloseTo(before.radius, 6);
    });

    it("points lie on the sphere for a grid of lat/lon", () => {
        for (let lat = -80; lat <= 80; lat += 10) for (let lon = -180; lon <= 180; lon += 30) {
            expect(norm(pointOf(lat, lon))).toBeCloseTo(R, 6);
        }
    });

    it("north at lon 0 is the camera's north; east at lon 0 is the camera's east", () => {
        const p0 = pointOf(0, 0);
        const b = basis(p0);
        const eps = 1e-4;
        const dNorth = unit(sub(pointOf(eps / D, 0), p0));
        const dEast = unit(sub(pointOf(0, eps / D), p0));
        expect(dot(dNorth, b.north)).toBeGreaterThan(0.999999);
        expect(dot(dEast, b.east)).toBeGreaterThan(0.999999);
    });

    it("heading 0 and heading 90 at lat 0 lon 0 look toward increasing lat and lon", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 0, 0);
        const p0 = cam.center;
        const look = (yaw: number) => {
            cam.radius = 500; cam.pitch = Math.PI / 4; cam.yaw = yaw;
            return unit(sub(p0, cam.position));
        };
        const eps = 1e-4;
        const dNorth = unit(sub(pointOf(eps / D, 0), p0));
        const dEast = unit(sub(pointOf(0, eps / D), p0));
        expect(dot(look(0), dNorth)).toBeGreaterThan(0.5);
        expect(dot(look(Math.PI / 2), dEast)).toBeGreaterThan(0.5);
    });

    it("the mapping agrees with the camera's own east/north at many points", () => {
        for (let lat = -80; lat <= 80; lat += 20) for (let lon = -170; lon <= 170; lon += 40) {
            const p = pointOf(lat, lon);
            const b = basis(p);
            const eps = 1e-4;
            const dNorth = unit(sub(pointOf(lat + eps, lon), pointOf(lat - eps, lon)));
            const dEast = unit(sub(pointOf(lat, lon + eps), pointOf(lat, lon - eps)));
            expect(dot(dNorth, b.north), `north @${lat},${lon}`).toBeGreaterThan(0.999);
            expect(dot(dEast, b.east), `east @${lat},${lon}`).toBeGreaterThan(0.999);
        }
    });

    it("a camera with heading 90 at a point looks toward positive longitude", () => {
        for (const [lat, lon] of [[0, 0], [0, 45], [30, -120], [-60, 90], [75, 10]] as const) {
            const cam = createGeospatialCamera({ planetRadius: R });
            centerOnLatLon(cam, lat, lon);
            cam.radius = 500; cam.pitch = Math.PI / 4; cam.yaw = Math.PI / 2;
            const look = unit(sub(cam.center, cam.position));
            const eps = 1e-4;
            const dEast = unit(sub(pointOf(lat, lon + eps), pointOf(lat, lon - eps)));
            expect(dot(look, dEast), `lat ${lat} lon ${lon}`).toBeGreaterThan(0.5);
        }
    });

    it("positive latitude moves toward the north pole (+Z side of the camera's frame)", () => {
        const p = pointOf(60, 20);
        const b = basis(p);
        const eps = 1e-4;
        const dLat = unit(sub(pointOf(60 + eps, 20), pointOf(60 - eps, 20)));
        expect(dot(dLat, b.north)).toBeGreaterThan(0.999);
        expect(pointOf(60, 20).z).toBeGreaterThan(0);
    });
});
