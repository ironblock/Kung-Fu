import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus";

function eyeOf(cam: ReturnType<typeof createArcRotateCamera>) {
    const w = cam.worldMatrix;
    return { x: w[12], y: w[13], z: w[14] };
}

function expectClose(a: number, b: number) {
    // World matrices are Float32 by default, so allow for single-precision rounding.
    expect(Math.abs(a - b)).toBeLessThan(1e-5);
}

describe("focusOn", () => {
    it("moves the eye by the same offset, keeps angles and radius, and shows at once", () => {
        const cam = createArcRotateCamera(0.7, 1.1, 5, { x: 1, y: 2, z: 3 });
        const before = eyeOf(cam); // read first so the cache is primed
        const point = { x: 10, y: -4, z: 2 };

        focusOn(cam, point);
        const after = eyeOf(cam); // read immediately, no frame in between

        expect(cam.alpha).toBe(0.7);
        expect(cam.beta).toBe(1.1);
        expect(cam.radius).toBe(5);
        expectClose(after.x - before.x, point.x - 1);
        expectClose(after.y - before.y, point.y - 2);
        expectClose(after.z - before.z, point.z - 3);

        // The camera looks straight at the point: forward axis points at it.
        const w = cam.worldMatrix;
        const dx = point.x - after.x, dy = point.y - after.y, dz = point.z - after.z;
        const len = Math.hypot(dx, dy, dz);
        expectClose(w[8], dx / len);
        expectClose(w[9], dy / len);
        expectClose(w[10], dz / len);
    });

    it("keeps orbiting the point after later angle and radius changes", () => {
        const cam = createArcRotateCamera(0, 1, 3, { x: 0, y: 0, z: 0 });
        const point = { x: 4, y: 1, z: -2 };
        focusOn(cam, point);

        cam.alpha = 2.2;
        cam.beta = 0.4;
        cam.radius = 8;
        const eye = eyeOf(cam);
        expectClose(Math.hypot(eye.x - point.x, eye.y - point.y, eye.z - point.z), 8);
        expect(cam.target.x).toBe(point.x);
        expect(cam.target.y).toBe(point.y);
        expect(cam.target.z).toBe(point.z);
    });

    it("can be called many times in a row", () => {
        const cam = createArcRotateCamera(0.3, 1.2, 4, { x: 0, y: 0, z: 0 });
        const points = [
            { x: 1, y: 0, z: 0 },
            { x: -3, y: 2, z: 5 },
            { x: 0, y: 0, z: 0 },
        ];
        for (const p of points) {
            focusOn(cam, p);
            const eye = eyeOf(cam);
            expectClose(Math.hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z), 4);
        }
    });

    it("clears pending pan inertia so the orbit centre does not drift", () => {
        const cam = createArcRotateCamera(0, 1, 3, { x: 0, y: 0, z: 0 });
        cam.inertialPanningX = 5;
        cam.inertialPanningY = -2;
        focusOn(cam, { x: 1, y: 1, z: 1 });
        expect(cam.inertialPanningX).toBe(0);
        expect(cam.inertialPanningY).toBe(0);
    });
});
