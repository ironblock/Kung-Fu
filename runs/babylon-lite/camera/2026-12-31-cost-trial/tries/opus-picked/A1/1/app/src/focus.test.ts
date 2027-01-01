import { describe, expect, it } from "vitest";
import { createArcRotateCamera, getCameraPosition, getViewMatrix, setCameraLimits } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

function expectedEye(a: number, b: number, r: number, t: { x: number; y: number; z: number }) {
    return {
        x: t.x + r * Math.cos(a) * Math.sin(b),
        y: t.y + r * Math.cos(b),
        z: t.z + r * Math.sin(a) * Math.sin(b),
    };
}

function expectClose(p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }) {
    expect(p.x).toBeCloseTo(q.x, 6);
    expect(p.y).toBeCloseTo(q.y, 6);
    expect(p.z).toBeCloseTo(q.z, 6);
}

/** Point in view space (from the view matrix, column-major, v' = V * p). */
function toView(v: ArrayLike<number>, p: { x: number; y: number; z: number }) {
    return {
        x: v[0] * p.x + v[4] * p.y + v[8] * p.z + v[12],
        y: v[1] * p.x + v[5] * p.y + v[9] * p.z + v[13],
        z: v[2] * p.x + v[6] * p.y + v[10] * p.z + v[14],
    };
}

describe("focusOn", () => {
    it("moves the eye by the target offset and looks at the point, right away", () => {
        const cam = createArcRotateCamera(0.7, 1.1, 10, { x: 1, y: 2, z: 3 });
        // Warm the caches so stale values would show up.
        const before = getCameraPosition(cam);
        getViewMatrix(cam);

        const p = { x: -4, y: 5, z: 0.5 };
        focusOn(cam, p);

        expect(cam.alpha).toBe(0.7);
        expect(cam.beta).toBe(1.1);
        expect(cam.radius).toBe(10);
        const after = getCameraPosition(cam);
        expectClose(after, { x: before.x + (p.x - 1), y: before.y + (p.y - 2), z: before.z + (p.z - 3) });

        const pv = toView(getViewMatrix(cam), p);
        expect(pv.x).toBeCloseTo(0, 6);
        expect(pv.y).toBeCloseTo(0, 6);
        expect(Math.abs(pv.z)).toBeCloseTo(10, 6);
    });

    it("keeps orbiting the point when angles or radius change", () => {
        const cam = createArcRotateCamera(0.3, 0.9, 5, { x: 0, y: 0, z: 0 });
        getCameraPosition(cam);
        const p = { x: 2, y: -1, z: 7 };
        focusOn(cam, p);
        p.x = 100; // caller mutating its object afterwards must not matter

        cam.alpha = 1.9;
        cam.beta = 0.4;
        cam.radius = 12;
        expectClose(getCameraPosition(cam), expectedEye(1.9, 0.4, 12, { x: 2, y: -1, z: 7 }));
        const pv = toView(getViewMatrix(cam), { x: 2, y: -1, z: 7 });
        expect(pv.x).toBeCloseTo(0, 6);
        expect(pv.y).toBeCloseTo(0, 6);
    });

    it("works when called many times in a row, including with a repeated point", () => {
        const cam = createArcRotateCamera(-1, 1.3, 8, { x: 0, y: 0, z: 0 });
        setCameraLimits(cam, { lowerRadiusLimit: 1, upperRadiusLimit: 20 });
        const points = [
            { x: 1, y: 0, z: 0 },
            { x: 1, y: 0, z: 0 },
            { x: 1, y: 3, z: 0 },
            { x: -2, y: 3, z: 9 },
            { x: 0, y: 0, z: 0 },
        ];
        for (const p of points) {
            focusOn(cam, p);
            expectClose(getCameraPosition(cam), expectedEye(-1, 1.3, 8, p));
        }
        focusOn(cam, cam.target); // aliasing the target itself is a no-op
        expectClose(getCameraPosition(cam), expectedEye(-1, 1.3, 8, { x: 0, y: 0, z: 0 }));
    });
});
