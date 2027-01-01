import { describe, expect, it } from "vitest";
import { createFreeCamera, enableOrthographicCamera, type Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position.ts";

// Camera at (x, y, z) looking down +Z (left-handed), with fov 90 degrees so tan(fov / 2) = 1.
function makeCamera(x = 0, y = 0, z = -10, farPlane = 100): Camera {
    const cam = createFreeCamera({ x, y, z }, { x, y, z: z + 1 });
    cam.fov = Math.PI / 2;
    cam.nearPlane = 0.1;
    cam.farPlane = farPlane;
    return cam;
}

function makeCanvas(width: number, height: number, cssWidth = width, cssHeight = height): HTMLCanvasElement {
    return { width, height, clientWidth: cssWidth, clientHeight: cssHeight } as unknown as HTMLCanvasElement;
}

describe("labelPosition", () => {
    it("places the camera's look-at point at the canvas centre", () => {
        const r = labelPosition(makeCamera(), makeCanvas(800, 400), { x: 0, y: 0, z: 0 });
        expect(r.x).toBeCloseTo(400);
        expect(r.y).toBeCloseTo(200);
        expect(r.visible).toBe(true);
    });

    it("maps right and up correctly (aspect 2, tan 1)", () => {
        // At depth 10, x = 10 gives ndcX = (1/2) * 10 / 10 = 0.5, so cssX = 0.75 * width.
        // y = 5 gives ndcY = 0.5, so cssY = 0.25 * height.
        const r = labelPosition(makeCamera(), makeCanvas(800, 400), { x: 10, y: 5, z: 0 });
        expect(r.x).toBeCloseTo(600);
        expect(r.y).toBeCloseTo(100);
        expect(r.visible).toBe(true);
    });

    it("treats a point beyond the far plane as visible", () => {
        const r = labelPosition(makeCamera(0, 0, -10, 100), makeCanvas(800, 400), { x: 0, y: 0, z: 5000 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400);
        expect(r.y).toBeCloseTo(200);
    });

    it("is not visible when behind the camera, but still gives a position", () => {
        const r = labelPosition(makeCamera(), makeCanvas(800, 400), { x: 0, y: 0, z: -50 });
        expect(r.visible).toBe(false);
        expect(Number.isFinite(r.x)).toBe(true);
    });

    it("is not visible when in front but outside the picture, and reports the off-edge position", () => {
        const r = labelPosition(makeCamera(), makeCanvas(800, 400), { x: 100, y: 0, z: 0 });
        expect(r.visible).toBe(false);
        // ndcX = (1/2) * 100 / 10 = 5, so cssX = (5 + 1) / 2 * 800 = 2400.
        expect(r.x).toBeCloseTo(2400);
        expect(r.y).toBeCloseTo(200);
    });

    it("scales to CSS size when the backing store differs from the displayed size", () => {
        // Backing 800x400 shown at 400x200 CSS px: the centre is still at (200, 100).
        const r = labelPosition(makeCamera(), makeCanvas(800, 400, 400, 200), { x: 0, y: 0, z: 0 });
        expect(r.x).toBeCloseTo(200);
        expect(r.y).toBeCloseTo(100);
        expect(r.visible).toBe(true);
    });

    it("returns a non-visible result for a canvas with no size", () => {
        const r = labelPosition(makeCamera(), makeCanvas(0, 0), { x: 0, y: 0, z: 0 });
        expect(r.visible).toBe(false);
    });

    it("handles floating-origin cameras, where the view matrix has no translation", () => {
        // Camera at (1000, 0, 990); a point 10 units in front of it is at (1000, 0, 1000).
        const cam = makeCamera(1000, 0, 990);
        (cam as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin = true;
        const r = labelPosition(cam, makeCanvas(800, 400), { x: 1000, y: 0, z: 1000 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400);
        expect(r.y).toBeCloseTo(200);
    });

    it("works with an orthographic camera", () => {
        const cam = makeCamera();
        enableOrthographicCamera(cam, { halfHeight: 10 });
        // Half-height 10 and aspect 2: x = 20 is the right edge, x = 21 is outside.
        const inside = labelPosition(cam, makeCanvas(800, 400), { x: 19, y: 0, z: 0 });
        const outside = labelPosition(cam, makeCanvas(800, 400), { x: 21, y: 0, z: 0 });
        expect(inside.visible).toBe(true);
        expect(outside.visible).toBe(false);
        expect(inside.x).toBeCloseTo(780);
    });
});
