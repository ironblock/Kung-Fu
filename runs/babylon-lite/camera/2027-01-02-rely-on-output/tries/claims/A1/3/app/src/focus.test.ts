import { describe, expect, it } from "vitest";
import { createArcRotateCamera, getCameraPosition, getViewMatrix } from "@babylonjs/lite";
import type { ArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.7, 1.1, 5, { x: 1, y: 2, z: 3 }) as unknown as ArcRotateCamera;
}

describe("focusOn", () => {
    it("keeps angles and radius, moves the camera by the same offset, and takes effect immediately", () => {
        const cam = makeCamera();
        const before = getCameraPosition(cam);
        const oldTarget = { x: cam.target.x, y: cam.target.y, z: cam.target.z };
        const alpha = cam.alpha, beta = cam.beta, radius = cam.radius;

        const point = { x: -4, y: 0.5, z: 9 };
        focusOn(cam, point);

        expect(cam.alpha).toBe(alpha);
        expect(cam.beta).toBe(beta);
        expect(cam.radius).toBe(radius);

        const after = getCameraPosition(cam);
        expect(after.x - before.x).toBeCloseTo(point.x - oldTarget.x, 5);
        expect(after.y - before.y).toBeCloseTo(point.y - oldTarget.y, 5);
        expect(after.z - before.z).toBeCloseTo(point.z - oldTarget.z, 5);

        // The camera sits `radius` from `point`, so the view looks straight at it.
        const dx = point.x - after.x, dy = point.y - after.y, dz = point.z - after.z;
        expect(Math.hypot(dx, dy, dz)).toBeCloseTo(radius, 5);

        // View matrix row 2 (forward, LH) should point from the eye to the point.
        const v = getViewMatrix(cam);
        const vx = v[0] * dx + v[4] * dy + v[8] * dz;
        const vy = v[1] * dx + v[5] * dy + v[9] * dz;
        const vz = v[2] * dx + v[6] * dy + v[10] * dz;
        expect(Math.abs(vx)).toBeLessThan(1e-6);
        expect(Math.abs(vy)).toBeLessThan(1e-6);
        expect(vz).toBeCloseTo(radius, 6);
    });

    it("keeps orbiting the point after later angle and radius changes, and can be called repeatedly", () => {
        const cam = makeCamera();
        focusOn(cam, { x: 10, y: 0, z: 0 });
        focusOn(cam, { x: -2, y: 1, z: 4 });
        expect(cam.target.x).toBe(-2);
        expect(cam.target.y).toBe(1);
        expect(cam.target.z).toBe(4);

        cam.alpha = cam.alpha + 0.5;
        cam.radius = 8;
        const p = getCameraPosition(cam);
        const d = Math.hypot(p.x + 2, p.y - 1, p.z - 4);
        expect(d).toBeCloseTo(8, 6);
    });
});
