import { describe, expect, it } from "vitest";
import { computeLocalBasis, createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371000;
const DEG = Math.PI / 180;

type V = { x: number; y: number; z: number };

function east(p: V): V {
    const up = { x: 0, y: 0, z: 0 };
    const e = { x: 0, y: 0, z: 0 };
    const n = { x: 0, y: 0, z: 0 };
    computeLocalBasis(p, e, n, up);
    return e;
}

function dot(a: V, b: V): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function sub(a: V, b: V): V {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function lookDirection(cam: GeospatialCamera): V {
    const d = sub(cam.center, cam.position);
    const len = Math.hypot(d.x, d.y, d.z);
    return { x: d.x / len, y: d.y / len, z: d.z / len };
}

describe("centerOnLatLon", () => {
    it("latitude 0, longitude 0 is the default centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(R, 0);
        expect(cam.center.y).toBeCloseTo(0, 0);
        expect(cam.center.z).toBeCloseTo(0, 0);
    });

    it("puts the centre on the sphere at the requested latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 40, -70);
        expect(Math.hypot(cam.center.x, cam.center.y, cam.center.z)).toBeCloseTo(R, 0);
        expect(cam.center.z / R).toBeCloseTo(Math.sin(40 * DEG), 9);
    });

    it("moves north with positive latitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 10, 0);
        const zNorth = cam.center.z;
        centerOnLatLon(cam, 20, 0);
        expect(cam.center.z).toBeGreaterThan(zNorth);
    });

    it("moves east with positive longitude, and heading 90 looks that way", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 0, 10);
        const here = { ...cam.center };
        centerOnLatLon(cam, 0, 10.5);
        const there = { ...cam.center };

        const e = east(here);
        expect(dot(sub(there, here), e)).toBeGreaterThan(0);

        centerOnLatLon(cam, 0, 10);
        cam.yaw = Math.PI / 2;
        cam.pitch = 0.5;
        expect(dot(lookDirection(cam), e)).toBeGreaterThan(0);
    });

    it("keeps zoom, heading and tilt unchanged", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.yaw = 0.7;
        cam.pitch = 0.9;
        cam.radius = 2_000_000;
        centerOnLatLon(cam, 60, 120);
        expect(cam.yaw).toBeCloseTo(0.7, 9);
        expect(cam.pitch).toBeCloseTo(0.9, 9);
        expect(cam.radius).toBeCloseTo(2_000_000, 3);
    });
});
