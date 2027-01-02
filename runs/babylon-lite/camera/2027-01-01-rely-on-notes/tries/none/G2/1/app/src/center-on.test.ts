import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.ts";

const R = 1000;
const DEG = Math.PI / 180;

function newCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

/** Surface point for a lat/lon, read back from the camera's centre. */
function pointAt(lat: number, lon: number): Vec3 {
    const cam = newCamera();
    centerOnLatLon(cam, lat, lon);
    return { ...cam.center };
}

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** Horizontal part of the camera's view direction (centre - eye), removing the up component. */
function horizontalLook(cam: GeospatialCamera): Vec3 {
    const look = sub(cam.center, cam.position);
    const up = { ...cam.center };
    const upLen = Math.hypot(up.x, up.y, up.z);
    const u = { x: up.x / upLen, y: up.y / upLen, z: up.z / upLen };
    const d = dot(look, u);
    return sub(look, { x: u.x * d, y: u.y * d, z: u.z * d });
}

describe("centerOnLatLon", () => {
    it("puts lat 0 lon 0 on the surface at the start centre", () => {
        const c = pointAt(0, 0);
        expect(c.x).toBeCloseTo(R, 6);
        expect(c.y).toBeCloseTo(0, 6);
        expect(c.z).toBeCloseTo(0, 6);
    });

    it("places points on the sphere at the requested latitude", () => {
        for (const [lat, lon] of [[45, 30], [-60, 120], [80, -170], [-80, 0]]) {
            const c = pointAt(lat, lon);
            expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 6);
            expect(Math.asin(c.z / R) / DEG).toBeCloseTo(lat, 6);
        }
    });

    it("moves north for increasing latitude when heading is north (0)", () => {
        const cam = newCamera();
        cam.yaw = 0;
        cam.pitch = 0.5;
        centerOnLatLon(cam, 0, 0);
        const before = { ...cam.center };
        centerOnLatLon(cam, 10, 0);
        const step = sub(cam.center, before);
        expect(dot(horizontalLook(cam), step)).toBeGreaterThan(0);
        expect(cam.center.z).toBeGreaterThan(0);
    });

    it("looks toward positive longitude when heading is east (90)", () => {
        for (const [lat, lon] of [[0, 0], [40, 70], [-60, -120], [79, 179]]) {
            const cam = newCamera();
            cam.yaw = Math.PI / 2;
            cam.pitch = 0.5;
            centerOnLatLon(cam, lat, lon);
            const step = sub(pointAt(lat, lon + 0.5), pointAt(lat, lon));
            expect(dot(horizontalLook(cam), step)).toBeGreaterThan(0);
        }
    });

    it("keeps heading, tilt and zoom unchanged", () => {
        const cam = newCamera();
        cam.radius = 2 * R; // set zoom first: pitch limits depend on radius
        cam.yaw = 1.1;
        cam.pitch = 0.7;
        centerOnLatLon(cam, -35, 150);
        expect(cam.yaw).toBeCloseTo(1.1, 12);
        expect(cam.pitch).toBeCloseTo(0.7, 12);
        expect(cam.radius).toBeCloseTo(2 * R, 9);
    });
});
