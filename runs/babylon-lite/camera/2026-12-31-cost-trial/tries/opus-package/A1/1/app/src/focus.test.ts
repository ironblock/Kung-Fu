import { describe, expect, it } from "vitest";
import { createArcRotateCamera, createTransformNode, getCameraPosition, getViewMatrix } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

type V = { x: number; y: number; z: number };

function expectVec(a: V, b: V) {
    expect(a.x).toBeCloseTo(b.x, 4);
    expect(a.y).toBeCloseTo(b.y, 4);
    expect(a.z).toBeCloseTo(b.z, 4);
}

/** Point `p` in view space (LH: forward is +z). */
function toView(m: ArrayLike<number>, p: V): V {
    return {
        x: m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12],
        y: m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13],
        z: m[2] * p.x + m[6] * p.y + m[10] * p.z + m[14],
    };
}

function expectLooksAt(cam: ReturnType<typeof createArcRotateCamera>, p: V) {
    const v = toView(getViewMatrix(cam), p);
    expect(v.x).toBeCloseTo(0, 4);
    expect(v.y).toBeCloseTo(0, 4);
    expect(Math.abs(v.z)).toBeCloseTo(cam.radius, 4);
}

describe("focusOn", () => {
    it("moves the eye by the target offset and looks at the point immediately", () => {
        const cam = createArcRotateCamera(0.7, 1.1, 10, { x: 0, y: 0, z: 0 });
        // Read once so matrices are cached (like a rendered frame).
        const before = getCameraPosition(cam);
        getViewMatrix(cam);

        const p = { x: 3, y: -2, z: 5 };
        focusOn(cam, p);

        expectVec(getCameraPosition(cam), { x: before.x + 3, y: before.y - 2, z: before.z + 5 });
        expectLooksAt(cam, p);
        expect(cam.alpha).toBe(0.7);
        expect(cam.beta).toBe(1.1);
        expect(cam.radius).toBe(10);
    });

    it("keeps orbiting the point after angle/radius changes, and does not retain the point", () => {
        const cam = createArcRotateCamera(0.2, 0.9, 8, { x: 1, y: 1, z: 1 });
        getViewMatrix(cam);
        const p = { x: -4, y: 2, z: 7 };
        focusOn(cam, p);
        p.x = 100; // caller reuses its object

        cam.alpha += 1.3;
        cam.beta = 0.5;
        cam.radius = 3;
        expectLooksAt(cam, { x: -4, y: 2, z: 7 });
        const e = getCameraPosition(cam);
        expect(Math.hypot(e.x + 4, e.y - 2, e.z - 7)).toBeCloseTo(3, 4);
    });

    it("handles repeated calls, including the same point twice", () => {
        const cam = createArcRotateCamera(1, 1, 5, { x: 0, y: 0, z: 0 });
        const e0 = getCameraPosition(cam);
        focusOn(cam, { x: 1, y: 0, z: 0 });
        getViewMatrix(cam);
        focusOn(cam, { x: 1, y: 0, z: 0 });
        focusOn(cam, { x: 0, y: 2, z: 0 });
        focusOn(cam, { x: 2, y: 2, z: 2 });
        expectVec(getCameraPosition(cam), { x: e0.x + 2, y: e0.y + 2, z: e0.z + 2 });
        expectLooksAt(cam, { x: 2, y: 2, z: 2 });
    });

    it("accepts the camera's own target object", () => {
        const cam = createArcRotateCamera(1, 1, 5, { x: 1, y: 2, z: 3 });
        focusOn(cam, cam.target);
        expectLooksAt(cam, { x: 1, y: 2, z: 3 });
    });

    it("clears pan momentum so the centre stays on the point", () => {
        const cam = createArcRotateCamera(1, 1, 5, { x: 0, y: 0, z: 0 });
        cam.inertialPanningX = 3;
        cam.inertialPanningY = -2;
        cam.inertialAlphaOffset = 0.1;
        focusOn(cam, { x: 1, y: 1, z: 1 });
        expect(cam.inertialPanningX).toBe(0);
        expect(cam.inertialPanningY).toBe(0);
        expect(cam.inertialAlphaOffset).toBe(0.1);
    });

    it("treats the point as world space when the camera is parented", () => {
        const parent = createTransformNode("rig", 10, 0, 0);
        const cam = createArcRotateCamera(1, 1, 5, { x: 0, y: 0, z: 0 });
        cam.parent = parent;
        const p = { x: 12, y: 1, z: -3 };
        focusOn(cam, p);
        const w = cam.worldMatrix;
        const eye = { x: w[12], y: w[13], z: w[14] };
        expect(Math.hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z)).toBeCloseTo(5, 4);
        expectLooksAt(cam, p);
    });
});
