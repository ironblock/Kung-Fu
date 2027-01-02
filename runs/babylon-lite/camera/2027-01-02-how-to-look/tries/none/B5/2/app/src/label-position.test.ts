import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position.ts";

// Backing store 200x100 shown at 400x200 CSS pixels: CSS is exactly 2x the backing pixels.
// fov = 90 degrees (tan = 1), aspect = 2, so a point at (x, y, z) has
// NDC x = x / (2 * z) and NDC y = y / z.
function makeCamera(position = { x: 0, y: 0, z: 0 }, target = { x: 0, y: 0, z: 1 }): Camera {
    const camera = createFreeCamera(position, target);
    camera.fov = Math.PI / 2;
    camera.nearPlane = 0.1;
    camera.farPlane = 100;
    return camera;
}

const canvas = {
    width: 200,
    height: 100,
    getBoundingClientRect: () => ({ width: 400, height: 200 }),
} as unknown as HTMLCanvasElement;

describe("labelPosition", () => {
    it("places a point straight ahead at the canvas centre and marks it visible", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: 10 });
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(100);
        expect(p.visible).toBe(true);
    });

    it("maps right and up correctly, with y measured from the top", () => {
        const right = labelPosition(makeCamera(), canvas, { x: 5, y: 0, z: 10 });
        expect(right.x).toBeCloseTo(250);
        expect(right.visible).toBe(true);

        const up = labelPosition(makeCamera(), canvas, { x: 0, y: 5, z: 10 });
        expect(up.y).toBeCloseTo(50);
        expect(up.visible).toBe(true);
    });

    it("reports a point in front but off to the side as not visible, with an unclamped position", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 50, y: 0, z: 10 });
        expect(p.x).toBeCloseTo(700);
        expect(p.visible).toBe(false);
    });

    it("treats points beyond the far plane as visible", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: 500 });
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(100);
        expect(p.visible).toBe(true);
    });

    it("never reports a point behind the camera as visible", () => {
        expect(labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: -10 }).visible).toBe(false);
        expect(labelPosition(makeCamera(), canvas, { x: 0.1, y: 0, z: -10 }).visible).toBe(false);
    });

    it("treats a point between the camera and the near plane as in front", () => {
        // The spec only excludes points behind the camera, so this is visible.
        expect(labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: 0.05 }).visible).toBe(true);
    });

    it("gives the same answer under floating origin, where the view matrix has no translation", () => {
        const camera = makeCamera({ x: 1000, y: 0, z: 1000 }, { x: 1000, y: 0, z: 1001 });
        (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin = true;
        const p = labelPosition(camera, canvas, { x: 1000, y: 0, z: 1010 });
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(100);
        expect(p.visible).toBe(true);
    });
});
