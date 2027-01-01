import { describe, expect, it } from "vitest";
import { computeLocalBasis, createGeospatialCamera } from "@babylonjs/lite";
import type { Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.ts";

const R = 6_378_137;
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a: Vec3) => Math.hypot(a.x, a.y, a.z);

describe("centerOnLatLon", () => {
    it("0,0 is the default centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const before = { ...cam.center };
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(before.x, 3);
        expect(cam.center.y).toBeCloseTo(before.y, 3);
        expect(cam.center.z).toBeCloseTo(before.z, 3);
    });

    it("puts the centre on the surface and positive latitude to the north (+Z)", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 45, 30);
        expect(len(cam.center)).toBeCloseTo(R, 3);
        expect(cam.center.z / R).toBeCloseTo(Math.sin(Math.PI / 4), 9);
        centerOnLatLon(cam, -80, 0);
        expect(cam.center.z / R).toBeCloseTo(-Math.sin((80 * Math.PI) / 180), 9);
    });

    it("heading 90° at 0,0 looks toward positive longitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.radius = R * 0.5;
        cam.pitch = 1.2;
        cam.yaw = Math.PI / 2;
        centerOnLatLon(cam, 0, 0);
        const origin = { ...cam.center };
        // The look direction, projected onto the ground, points from 0,0 toward +longitude.
        const look = sub(cam.center, cam.position);
        centerOnLatLon(cam, 0, 10);
        const towardEast = sub(cam.center, origin);
        expect(dot(look, towardEast)).toBeGreaterThan(0);
        centerOnLatLon(cam, 0, -10);
        expect(dot(look, sub(cam.center, origin))).toBeLessThan(0);
    });

    it("positive longitude follows the camera's own east everywhere", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        for (const [lat, lon] of [[0, 0], [40, 120], [-60, -75], [10, 179]]) {
            centerOnLatLon(cam, lat, lon);
            const p = { ...cam.center };
            const e: Vec3 = { x: 0, y: 0, z: 0 };
            const n: Vec3 = { x: 0, y: 0, z: 0 };
            const u: Vec3 = { x: 0, y: 0, z: 0 };
            computeLocalBasis(p, e, n, u);
            centerOnLatLon(cam, lat, lon + 0.01);
            expect(dot(sub(cam.center, p), e)).toBeGreaterThan(0);
            centerOnLatLon(cam, lat + 0.01, lon);
            expect(dot(sub(cam.center, p), n)).toBeGreaterThan(0);
        }
    });

    it("keeps zoom, heading and tilt", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.radius = R * 0.3;
        cam.pitch = 0.9;
        cam.yaw = -2.1;
        const { yaw, pitch, radius } = cam;
        centerOnLatLon(cam, 51.5, -0.12);
        expect(cam.yaw).toBe(yaw);
        expect(cam.pitch).toBe(pitch);
        expect(cam.radius).toBe(radius);
        expect(len(sub(cam.position, cam.center))).toBeCloseTo(radius, 3);
    });
});
