import { describe, expect, it } from "vitest";
import { createArcRotateCamera, ObservableVec3 } from "@babylonjs/lite";
import type { ArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

function eye(cam: ArcRotateCamera): { x: number; y: number; z: number } {
    const w = cam.worldMatrix;
    return { x: w[12], y: w[13], z: w[14] };
}

// Eye position the orbit formula gives for the camera's current pose.
function expectedEye(cam: ArcRotateCamera): { x: number; y: number; z: number } {
    const sinB = Math.sin(cam.beta);
    return {
        x: cam.target.x + cam.radius * Math.cos(cam.alpha) * sinB,
        y: cam.target.y + cam.radius * Math.cos(cam.beta),
        z: cam.target.z + cam.radius * Math.sin(cam.alpha) * sinB,
    };
}

function expectClose(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
    expect(a.x).toBeCloseTo(b.x, 5);
    expect(a.y).toBeCloseTo(b.y, 5);
    expect(a.z).toBeCloseTo(b.z, 5);
}

describe("focusOn", () => {
    it("moves the eye by the same offset as the target and keeps angles and radius", () => {
        const cam = createArcRotateCamera(0.7, 1.1, 12, { x: 1, y: 2, z: 3 });
        const before = eye(cam);
        const point = { x: 4, y: -1, z: 5 };

        focusOn(cam, point);

        expect(cam.alpha).toBe(0.7);
        expect(cam.beta).toBe(1.1);
        expect(cam.radius).toBe(12);
        expect(cam.target.x).toBe(4);
        expect(cam.target.y).toBe(-1);
        expect(cam.target.z).toBe(5);
        const after = eye(cam);
        expect(after.x - before.x).toBeCloseTo(point.x - 1, 5);
        expect(after.y - before.y).toBeCloseTo(point.y - 2, 5);
        expect(after.z - before.z).toBeCloseTo(point.z - 3, 5);
    });

    it("is visible in the same frame: the world matrix is current right after the call", () => {
        const cam = createArcRotateCamera(0.3, 0.9, 8, { x: 0, y: 0, z: 0 });
        eye(cam); // prime the cached world matrix
        focusOn(cam, { x: 10, y: 0, z: 0 });
        expectClose(eye(cam), expectedEye(cam));
    });

    it("keeps orbiting the point after later angle and radius changes", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        focusOn(cam, { x: 2, y: 3, z: -4 });
        cam.alpha = 2.2;
        cam.beta = 0.4;
        cam.radius = 9;
        expect(cam.target.x).toBe(2);
        expect(cam.target.y).toBe(3);
        expect(cam.target.z).toBe(-4);
        expectClose(eye(cam), expectedEye(cam));
    });

    it("can be called many times in a row", () => {
        const cam = createArcRotateCamera(0.5, 1.2, 6, { x: 0, y: 0, z: 0 });
        const points = [
            { x: 1, y: 0, z: 0 },
            { x: -3, y: 2, z: 7 },
            { x: 0, y: 0, z: 0 },
            { x: 5, y: 5, z: 5 },
        ];
        for (const p of points) {
            focusOn(cam, p);
            expect(cam.target.x).toBe(p.x);
            expect(cam.target.y).toBe(p.y);
            expect(cam.target.z).toBe(p.z);
            expectClose(eye(cam), expectedEye(cam));
        }
    });

    it("still updates the camera when the target was replaced with a plain object", () => {
        const cam = createArcRotateCamera(0.4, 1.0, 7, { x: 0, y: 0, z: 0 });
        eye(cam); // prime the cache
        cam.target = { x: 0, y: 0, z: 0 };
        focusOn(cam, { x: 3, y: 1, z: -2 });
        expect(cam.alpha).toBe(0.4);
        expect(cam.beta).toBe(1.0);
        expect(cam.radius).toBe(7);
        expectClose(eye(cam), expectedEye(cam));
    });

    it("keeps an ObservableVec3 target as the same object", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const t = cam.target;
        expect(t).toBeInstanceOf(ObservableVec3);
        focusOn(cam, { x: 1, y: 1, z: 1 });
        expect(cam.target).toBe(t);
    });
});
