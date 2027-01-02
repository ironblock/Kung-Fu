import { describe, expect, it } from "vitest";
import { createArcRotateCamera, getViewMatrix, type ArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus";

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.7, 1.1, 5, { x: 1, y: 2, z: 3 });
}

// Plain copy of the target values; ObservableVec3 holds private fields, so toEqual on it fails.
function targetValues(cam: ArcRotateCamera) {
    return { x: cam.target.x, y: cam.target.y, z: cam.target.z };
}

function eye(cam: ArcRotateCamera) {
    const w = cam.worldMatrix;
    return { x: w[12], y: w[13], z: w[14] };
}

// Transform a world point by the view matrix; returns camera-space coordinates.
function toViewSpace(cam: ArcRotateCamera, p: { x: number; y: number; z: number }) {
    const v = getViewMatrix(cam);
    return {
        x: v[0] * p.x + v[4] * p.y + v[8] * p.z + v[12],
        y: v[1] * p.x + v[5] * p.y + v[9] * p.z + v[13],
        z: v[2] * p.x + v[6] * p.y + v[10] * p.z + v[14],
    };
}

// The world matrix is Float32, so compare with a tolerance well above float32 rounding.
function expectClose(a: number, b: number, eps = 1e-5) {
    expect(Math.abs(a - b)).toBeLessThan(eps);
}

describe("focusOn", () => {
    it("keeps angles and radius, and moves the eye by the target offset", () => {
        const cam = makeCamera();
        const before = eye(cam);
        const oldTarget = { ...cam.target };
        const point = { x: -4, y: 0.5, z: 7 };

        focusOn(cam, point);

        expect(cam.alpha).toBe(0.7);
        expect(cam.beta).toBe(1.1);
        expect(cam.radius).toBe(5);
        expect(targetValues(cam)).toEqual(point);

        const after = eye(cam);
        expectClose(after.x - before.x, point.x - oldTarget.x);
        expectClose(after.y - before.y, point.y - oldTarget.y);
        expectClose(after.z - before.z, point.z - oldTarget.z);
    });

    it("looks straight at the point in the same frame", () => {
        const cam = makeCamera();
        // Read the view first, so the cache is warm before the change.
        getViewMatrix(cam);
        const point = { x: -4, y: 0.5, z: 7 };

        focusOn(cam, point);

        const c = toViewSpace(cam, point);
        expectClose(c.x, 0);
        expectClose(c.y, 0);
        expect(c.z).toBeGreaterThan(0);
    });

    it("keeps orbiting the point when angles or radius change later", () => {
        const cam = makeCamera();
        const point = { x: -4, y: 0.5, z: 7 };
        focusOn(cam, point);

        cam.alpha = 2.2;
        cam.beta = 0.4;
        cam.radius = 9;

        const c = toViewSpace(cam, point);
        expectClose(c.x, 0);
        expectClose(c.y, 0);
        expect(c.z).toBeGreaterThan(0);
        expectClose(Math.hypot(eye(cam).x - point.x, eye(cam).y - point.y, eye(cam).z - point.z), 9);
    });

    it("works when called many times in a row", () => {
        const cam = makeCamera();
        const points = [
            { x: 1, y: 1, z: 1 },
            { x: -3, y: 2, z: 0 },
            { x: 0, y: 0, z: 0 },
            { x: 10, y: -1, z: 4 },
        ];
        for (const p of points) {
            focusOn(cam, p);
            const c = toViewSpace(cam, p);
            expectClose(c.x, 0);
            expectClose(c.y, 0);
            expect(c.z).toBeGreaterThan(0);
        }
        expect(targetValues(cam)).toEqual(points[points.length - 1]);
    });

    it("does not keep a reference to the point object", () => {
        const cam = makeCamera();
        const point = { x: 2, y: 2, z: 2 };
        focusOn(cam, point);
        point.x = 100;
        expect(cam.target.x).toBe(2);
    });

    it("drops a pending pan so the camera stays on the point", () => {
        const cam = makeCamera();
        cam.inertialPanningX = 3;
        cam.inertialPanningY = -2;
        const point = { x: 4, y: 4, z: 4 };

        focusOn(cam, point);

        expect(cam.inertialPanningX).toBe(0);
        expect(cam.inertialPanningY).toBe(0);
        expect(targetValues(cam)).toEqual(point);
    });
});
