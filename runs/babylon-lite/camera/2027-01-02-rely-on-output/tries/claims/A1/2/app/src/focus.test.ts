import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

function expectSameMatrix(a: ArrayLike<number>, b: ArrayLike<number>) {
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) {
        expect(a[i]).toBeCloseTo(b[i], 5);
    }
}

describe("focusOn", () => {
    it("moves the camera by the offset to the point, visible on the next read", () => {
        const cam = createArcRotateCamera(0.7, 1.1, 12, { x: 1, y: 2, z: 3 });
        const before = Array.from(cam.worldMatrix); // populate the cache first

        const p = { x: -4, y: 0.5, z: 9 };
        focusOn(cam, p);

        const ref = createArcRotateCamera(0.7, 1.1, 12, p);
        expectSameMatrix(cam.worldMatrix, ref.worldMatrix);
        expect(Array.from(cam.worldMatrix)).not.toEqual(before);

        // Eye moved by the same offset as the target.
        const off = { x: p.x - 1, y: p.y - 2, z: p.z - 3 };
        expect(cam.worldMatrix[12]).toBeCloseTo(ref.worldMatrix[12], 5);
        expect(cam.worldMatrix[13]).toBeCloseTo(ref.worldMatrix[13], 5);
        expect(cam.worldMatrix[14]).toBeCloseTo(ref.worldMatrix[14], 5);
        expect(off.x).toBe(-5);
    });

    it("keeps orbiting the point after later angle and radius changes", () => {
        const cam = createArcRotateCamera(0.2, 0.9, 5, { x: 0, y: 0, z: 0 });
        cam.worldMatrix; // populate cache
        focusOn(cam, { x: 3, y: 1, z: -2 });
        cam.alpha = 2.0;
        cam.beta = 0.4;
        cam.radius = 7;

        const ref = createArcRotateCamera(2.0, 0.4, 7, { x: 3, y: 1, z: -2 });
        expectSameMatrix(cam.worldMatrix, ref.worldMatrix);
    });

    it("works across many consecutive calls", () => {
        const cam = createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
        let last = { x: 0, y: 0, z: 0 };
        for (let i = 0; i < 50; i++) {
            last = { x: Math.sin(i), y: i * 0.1, z: Math.cos(i) * 2 };
            focusOn(cam, last);
        }
        const ref = createArcRotateCamera(0.5, 1.0, 10, last);
        expectSameMatrix(cam.worldMatrix, ref.worldMatrix);
        expect(cam.target.x).toBe(last.x);
        expect(cam.target.y).toBe(last.y);
        expect(cam.target.z).toBe(last.z);
    });
});
