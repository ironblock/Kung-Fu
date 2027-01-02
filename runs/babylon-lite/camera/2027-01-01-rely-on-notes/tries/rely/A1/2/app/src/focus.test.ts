import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

function eyeOf(cam: ArcRotateCamera): { x: number; y: number; z: number } {
    const w = cam.worldMatrix;
    return { x: w[12], y: w[13], z: w[14] };
}

function dist(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe("focusOn", () => {
    it("moves the camera by the offset from the old centre and keeps angles and distance", () => {
        const cam = createArcRotateCamera(0.7, 1.1, 5, { x: 1, y: 2, z: 3 }) as unknown as ArcRotateCamera;
        const eyeBefore = eyeOf(cam);
        const oldTarget = { x: cam.target.x, y: cam.target.y, z: cam.target.z };
        const point = { x: -4, y: 0.5, z: 9 };

        focusOn(cam, point);

        const eyeAfter = eyeOf(cam);
        expect(eyeAfter.x - eyeBefore.x).toBeCloseTo(point.x - oldTarget.x, 6);
        expect(eyeAfter.y - eyeBefore.y).toBeCloseTo(point.y - oldTarget.y, 6);
        expect(eyeAfter.z - eyeBefore.z).toBeCloseTo(point.z - oldTarget.z, 6);
        expect(cam.alpha).toBe(0.7);
        expect(cam.beta).toBe(1.1);
        expect(cam.radius).toBe(5);
        expect(cam.target).toMatchObject(point);
    });

    it("looks straight at the point, at the same distance", () => {
        const cam = createArcRotateCamera(0.3, 0.9, 7, { x: 0, y: 0, z: 0 }) as unknown as ArcRotateCamera;
        const point = { x: 2, y: -1, z: 4 };

        focusOn(cam, point);

        const w = cam.worldMatrix;
        const eye = eyeOf(cam);
        expect(dist(eye, point)).toBeCloseTo(7, 6);
        // Column 2 of the world matrix is the view axis. Its sign depends on handedness, so compare |dot|.
        const toPoint = { x: (point.x - eye.x) / 7, y: (point.y - eye.y) / 7, z: (point.z - eye.z) / 7 };
        const dot = w[8] * toPoint.x + w[9] * toPoint.y + w[10] * toPoint.z;
        expect(Math.abs(dot)).toBeCloseTo(1, 6);
    });

    it("keeps orbiting the point when angles or distance change later", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 }) as unknown as ArcRotateCamera;
        const point = { x: 3, y: 1, z: -2 };

        focusOn(cam, point);
        cam.alpha += 0.5;
        cam.beta -= 0.2;
        cam.radius = 9;

        expect(cam.target).toMatchObject(point);
        expect(dist(eyeOf(cam), point)).toBeCloseTo(9, 6);
    });

    it("can be called many times in a row", () => {
        const cam = createArcRotateCamera(0.4, 1.2, 6, { x: 0, y: 0, z: 0 }) as unknown as ArcRotateCamera;
        const eyeStart = eyeOf(cam);
        const points = [
            { x: 1, y: 0, z: 0 },
            { x: -3, y: 2, z: 5 },
            { x: 10, y: -7, z: 0.25 },
        ];
        for (const p of points) focusOn(cam, p);

        const last = points[points.length - 1];
        expect(cam.target).toMatchObject(last);
        expect(dist(eyeOf(cam), last)).toBeCloseTo(6, 6);
        // Net movement equals the offset from the starting centre to the last point.
        const eyeEnd = eyeOf(cam);
        expect(eyeEnd.x - eyeStart.x).toBeCloseTo(last.x, 6);
        expect(eyeEnd.y - eyeStart.y).toBeCloseTo(last.y, 6);
        expect(eyeEnd.z - eyeStart.z).toBeCloseTo(last.z, 6);
    });
});
