import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import { focusOn } from "./focus.ts";

// Eye position of an orbit camera, taken from its world matrix translation.
function eyeOf(cam: ReturnType<typeof createArcRotateCamera>): [number, number, number] {
    const m = cam.worldMatrix;
    return [m[12], m[13], m[14]];
}

function expectClose(actual: number[], expected: number[]) {
    expect(actual.length).toBe(expected.length);
    actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 5));
}

describe("focusOn", () => {
    it("moves the eye by the same offset as the target and keeps angles/radius", () => {
        const cam = createArcRotateCamera(0.7, 1.1, 12, { x: 1, y: 2, z: 3 });
        const before = eyeOf(cam);
        const point = { x: 5, y: -1, z: 4 };

        focusOn(cam, point);
        const after = eyeOf(cam);

        const offset = [point.x - 1, point.y - 2, point.z - 3];
        expectClose(
            [after[0] - before[0], after[1] - before[1], after[2] - before[2]],
            offset,
        );
        expect(cam.alpha).toBe(0.7);
        expect(cam.beta).toBe(1.1);
        expect(cam.radius).toBe(12);
        expect(cam.target.x).toBe(5);
        expect(cam.target.y).toBe(-1);
        expect(cam.target.z).toBe(4);
    });

    it("updates the view immediately after the call", () => {
        const cam = createArcRotateCamera(0.3, 1.0, 8, { x: 0, y: 0, z: 0 });
        eyeOf(cam); // prime the cached world matrix
        focusOn(cam, { x: 10, y: 0, z: 0 });
        const e = eyeOf(cam);
        // Eye must be at distance `radius` from the new target.
        const d = Math.hypot(e[0] - 10, e[1] - 0, e[2] - 0);
        expect(d).toBeCloseTo(8, 5);
    });

    it("keeps orbiting the focused point after later angle/radius changes", () => {
        const cam = createArcRotateCamera(0, 1.2, 6, { x: 0, y: 0, z: 0 });
        focusOn(cam, { x: -4, y: 3, z: 2 });
        cam.alpha = 2.0;
        cam.radius = 9;
        const e = eyeOf(cam);
        const d = Math.hypot(e[0] + 4, e[1] - 3, e[2] - 2);
        expect(d).toBeCloseTo(9, 5);
    });

    it("can be called repeatedly", () => {
        const cam = createArcRotateCamera(0.5, 0.9, 5, { x: 0, y: 0, z: 0 });
        focusOn(cam, { x: 1, y: 1, z: 1 });
        focusOn(cam, { x: 2, y: 0, z: -2 });
        focusOn(cam, { x: 2, y: 0, z: -2 });
        const e = eyeOf(cam);
        const d = Math.hypot(e[0] - 2, e[1], e[2] + 2);
        expect(d).toBeCloseTo(5, 5);
    });
});
