import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus";

function eyeOf(cam: { worldMatrix: ArrayLike<number> }) {
    return { x: cam.worldMatrix[12], y: cam.worldMatrix[13], z: cam.worldMatrix[14] };
}

function dist(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe("focusOn", () => {
    it("moves the eye by the offset from the old centre to the point, at once", () => {
        const cam = createArcRotateCamera(0.5, 1.0, 10, { x: 1, y: 2, z: 3 });
        const before = eyeOf(cam); // prime the world-matrix cache
        const point = { x: 5, y: -1, z: 7 };

        focusOn(cam, point);
        const after = eyeOf(cam);

        expect(after.x - before.x).toBeCloseTo(point.x - 1, 6);
        expect(after.y - before.y).toBeCloseTo(point.y - 2, 6);
        expect(after.z - before.z).toBeCloseTo(point.z - 3, 6);
        expect(cam.target.x).toBe(5);
        expect(cam.target.y).toBe(-1);
        expect(cam.target.z).toBe(7);
        expect(cam.alpha).toBe(0.5);
        expect(cam.beta).toBe(1.0);
        expect(cam.radius).toBe(10);
    });

    it("keeps orbiting the point when angles or radius change later", () => {
        const cam = createArcRotateCamera(0.5, 1.0, 10, { x: 1, y: 2, z: 3 });
        const point = { x: 5, y: -1, z: 7 };
        focusOn(cam, point);

        cam.alpha = 2.0;
        expect(dist(eyeOf(cam), point)).toBeCloseTo(10, 6);
        cam.beta = 0.3;
        expect(dist(eyeOf(cam), point)).toBeCloseTo(10, 6);
        cam.radius = 4;
        expect(dist(eyeOf(cam), point)).toBeCloseTo(4, 6);
    });

    it("can be called many times in a row, each time moving the orbit centre", () => {
        const cam = createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
        eyeOf(cam);
        const pts = [
            { x: 3, y: 0, z: 0 },
            { x: -2, y: 4, z: 1 },
            { x: 0, y: 0, z: 0 },
        ];
        for (const p of pts) {
            focusOn(cam, p);
            expect(cam.target.x).toBe(p.x);
            expect(cam.target.y).toBe(p.y);
            expect(cam.target.z).toBe(p.z);
            expect(dist(eyeOf(cam), p)).toBeCloseTo(10, 6);
        }
    });

    it("clears residual pan momentum so the centre does not drift", () => {
        const cam = createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
        cam.inertialPanningX = 3;
        cam.inertialPanningY = -2;
        focusOn(cam, { x: 1, y: 1, z: 1 });
        expect(cam.inertialPanningX).toBe(0);
        expect(cam.inertialPanningY).toBe(0);
    });
});

describe("library note: target reassignment", () => {
    it("reassigning camera.target does not dirty the camera; the next changing alpha/beta/radius write picks it up", () => {
        const cam = createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
        const staleCheck = eyeOf(cam);

        cam.target = { x: 100, y: 0, z: 0 };
        expect(eyeOf(cam).x).toBeCloseTo(staleCheck.x, 9); // still stale

        cam.radius = cam.radius; // same value: no dirty
        expect(eyeOf(cam).x).toBeCloseTo(staleCheck.x, 9);

        cam.alpha = cam.alpha + 0.1; // changing write: dirty, uses new target
        expect(eyeOf(cam).x).toBeGreaterThan(50);
    });
});
