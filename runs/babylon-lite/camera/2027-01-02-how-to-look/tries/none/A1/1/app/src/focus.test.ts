import { describe, it, expect } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

// Eye position as the library computes it: target + radius * spherical(alpha, beta).
function expectedEye(alpha: number, beta: number, radius: number, t: { x: number; y: number; z: number }) {
    const sinB = Math.sin(beta);
    return {
        x: t.x + radius * Math.cos(alpha) * sinB,
        y: t.y + radius * Math.cos(beta),
        z: t.z + radius * Math.sin(alpha) * sinB,
    };
}

function eyeFromWorld(cam: { worldMatrix: ArrayLike<number> }) {
    const m = cam.worldMatrix;
    return { x: m[12], y: m[13], z: m[14] };
}

function expectClose(a: number, b: number, eps = 1e-5) {
    expect(Math.abs(a - b)).toBeLessThan(eps);
}

describe("focusOn", () => {
    it("moves the camera by the old-centre-to-point offset and keeps angles and radius", () => {
        const cam = createArcRotateCamera(0.3, 1.0, 10, { x: 1, y: 2, z: 3 });
        const oldEye = eyeFromWorld(cam);
        const point = { x: -4, y: 5, z: 0.5 };

        focusOn(cam, point);

        expect(cam.alpha).toBe(0.3);
        expect(cam.beta).toBe(1.0);
        expect(cam.radius).toBe(10);
        expect(cam.target.x).toBe(point.x);
        expect(cam.target.y).toBe(point.y);
        expect(cam.target.z).toBe(point.z);

        const eye = eyeFromWorld(cam);
        expectClose(eye.x, oldEye.x + (point.x - 1));
        expectClose(eye.y, oldEye.y + (point.y - 2));
        expectClose(eye.z, oldEye.z + (point.z - 3));
    });

    it("shows the new pose at once, in the same frame", () => {
        const cam = createArcRotateCamera(0.3, 1.0, 10, { x: 0, y: 0, z: 0 });
        const before = eyeFromWorld(cam); // reads and caches the world matrix
        expect(before.x).not.toBeCloseTo(7, 3);

        focusOn(cam, { x: 7, y: 0, z: 0 });

        const eye = eyeFromWorld(cam); // read right after the call
        const exp = expectedEye(0.3, 1.0, 10, { x: 7, y: 0, z: 0 });
        expectClose(eye.x, exp.x);
        expectClose(eye.y, exp.y);
        expectClose(eye.z, exp.z);
    });

    it("looks straight at the point", () => {
        const cam = createArcRotateCamera(-1.2, 0.7, 25, { x: 0, y: 0, z: 0 });
        const point = { x: 3, y: -2, z: 8 };

        focusOn(cam, point);

        const eye = eyeFromWorld(cam);
        const m = cam.worldMatrix;
        // Column 2 of the camera world matrix is the view direction (left-handed build).
        const fwd = { x: m[8], y: m[9], z: m[10] };
        const dir = { x: point.x - eye.x, y: point.y - eye.y, z: point.z - eye.z };
        const len = Math.hypot(dir.x, dir.y, dir.z);
        expectClose(len, 25);
        expectClose(fwd.x, dir.x / len);
        expectClose(fwd.y, dir.y / len);
        expectClose(fwd.z, dir.z / len);
    });

    it("keeps orbiting the point when angles or radius change afterwards", () => {
        const cam = createArcRotateCamera(0, 1.2, 10, { x: 0, y: 0, z: 0 });
        const point = { x: 4, y: 1, z: -6 };
        focusOn(cam, point);

        cam.alpha += 0.8;
        cam.beta -= 0.3;
        cam.radius = 6;

        const eye = eyeFromWorld(cam);
        const d = Math.hypot(eye.x - point.x, eye.y - point.y, eye.z - point.z);
        expectClose(d, 6);
        expect(cam.target.x).toBe(point.x);
        expect(cam.target.y).toBe(point.y);
        expect(cam.target.z).toBe(point.z);
    });

    it("can be called many times in a row", () => {
        const cam = createArcRotateCamera(0.5, 0.9, 12, { x: 0, y: 0, z: 0 });
        const points = [
            { x: 1, y: 0, z: 0 },
            { x: -2, y: 3, z: 4 },
            { x: 0, y: 0, z: 0 },
        ];
        for (const p of points) {
            focusOn(cam, p);
            const eye = eyeFromWorld(cam);
            const exp = expectedEye(0.5, 0.9, 12, p);
            expectClose(eye.x, exp.x);
            expectClose(eye.y, exp.y);
            expectClose(eye.z, exp.z);
        }
    });

    it("copies the point instead of keeping a reference to it", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const point = { x: 1, y: 1, z: 1 };
        focusOn(cam, point);
        point.x = 100;
        expect(cam.target.x).toBe(1);
    });

    it("clears pending pan momentum so the orbit centre stays on the point", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        cam.inertialPanningX = 0.5;
        cam.inertialPanningY = -0.25;
        focusOn(cam, { x: 2, y: 2, z: 2 });
        expect(cam.inertialPanningX).toBe(0);
        expect(cam.inertialPanningY).toBe(0);
    });
});
