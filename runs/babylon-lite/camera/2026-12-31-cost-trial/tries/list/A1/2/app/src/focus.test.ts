import { describe, expect, it } from "vitest";
import { createArcRotateCamera, getCameraPosition, getViewMatrix } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

function dist(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Point in view space (column-major view matrix, w = 1). */
function toView(m: ArrayLike<number>, p: { x: number; y: number; z: number }) {
    return {
        x: m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12],
        y: m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13],
        z: m[2] * p.x + m[6] * p.y + m[10] * p.z + m[14],
    };
}

describe("focusOn", () => {
    it("moves the eye by the target offset, keeps angles and radius, and looks at the point at once", () => {
        const cam = createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
        const before = getCameraPosition(cam);
        getViewMatrix(cam); // populate the view cache so a stale cache would show

        const p = { x: 5, y: 2, z: -3 };
        focusOn(cam, p);

        const after = getCameraPosition(cam);
        // positions come from float32 matrices, so allow float32-level error
        expect(after.x - before.x).toBeCloseTo(5, 5);
        expect(after.y - before.y).toBeCloseTo(2, 5);
        expect(after.z - before.z).toBeCloseTo(-3, 5);
        expect(cam.alpha).toBe(0.5);
        expect(cam.beta).toBe(1.0);
        expect(cam.radius).toBe(10);

        const v = toView(getViewMatrix(cam), p);
        expect(Math.abs(v.x)).toBeLessThan(1e-6);
        expect(Math.abs(v.y)).toBeLessThan(1e-6);
        expect(Math.abs(Math.abs(v.z) - 10)).toBeLessThan(1e-6);
    });

    it("keeps orbiting the point when angles or radius change later", () => {
        const cam = createArcRotateCamera(0, 1.2, 7, { x: 0, y: 0, z: 0 });
        const p = { x: -4, y: 3, z: 8 };
        focusOn(cam, p);

        for (const [a, b, r] of [
            [1.0, 0.7, 7],
            [2.5, 1.9, 7],
            [-0.3, 1.0, 12],
        ] as const) {
            cam.alpha = a;
            cam.beta = b;
            cam.radius = r;
            expect(dist(getCameraPosition(cam), p)).toBeCloseTo(r, 6);
        }
    });

    it("can be called many times in a row", () => {
        const cam = createArcRotateCamera(0.4, 1.1, 5, { x: 0, y: 0, z: 0 });
        const p1 = { x: 1, y: 2, z: 3 };
        const p2 = { x: -2, y: 0.5, z: 4 };
        focusOn(cam, p1);
        focusOn(cam, p1);
        focusOn(cam, p2);
        expect(dist(getCameraPosition(cam), p2)).toBeCloseTo(5, 6);
        expect(cam.target.x).toBe(p2.x);
        expect(cam.target.y).toBe(p2.y);
        expect(cam.target.z).toBe(p2.z);
    });

    it("works when the target was replaced by a plain object", () => {
        const cam = createArcRotateCamera(0.3, 0.9, 6, { x: 0, y: 0, z: 0 });
        cam.target = { x: 1, y: 1, z: 1 }; // plain object: no notifications
        getViewMatrix(cam);
        const p = { x: 3, y: -1, z: 2 };
        focusOn(cam, p);

        expect(dist(getCameraPosition(cam), p)).toBeCloseTo(6, 6);
        const v = toView(getViewMatrix(cam), p);
        expect(Math.abs(v.x)).toBeLessThan(1e-6);
        expect(Math.abs(v.y)).toBeLessThan(1e-6);

        // later in-place writes to the (now observable) target still move the view
        cam.target.x = -5;
        expect(dist(getCameraPosition(cam), { x: -5, y: -1, z: 2 })).toBeCloseTo(6, 6);
    });
});
