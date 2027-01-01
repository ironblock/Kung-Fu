import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position";

// Minimal canvas stand-in: backing size in device pixels, layout size in CSS pixels.
function fakeCanvas(width: number, height: number, cssWidth = width, cssHeight = height): HTMLCanvasElement {
    return { width, height, clientWidth: cssWidth, clientHeight: cssHeight } as unknown as HTMLCanvasElement;
}

// Camera at `position` looking along +Z (left-handed build: +Z is forward).
function cameraAt(position: { x: number; y: number; z: number }): Camera {
    return createFreeCamera(position, { x: position.x, y: position.y, z: position.z + 1 }) as unknown as Camera;
}

describe("labelPosition", () => {
    it("puts a point straight ahead at the canvas centre, visible", () => {
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        const r = labelPosition(cam, fakeCanvas(800, 600), { x: 0, y: 0, z: 10 });
        expect(r.x).toBeCloseTo(400, 6);
        expect(r.y).toBeCloseTo(300, 6);
        expect(r.visible).toBe(true);
    });

    it("matches a hand-computed position (fov 0.8, aspect 4/3)", () => {
        // ndcY = (1/10) / tan(0.4); y = 300 * (1 - ndcY). Points above the centre have smaller y.
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        const r = labelPosition(cam, fakeCanvas(800, 600), { x: 0, y: 1, z: 10 });
        const expectedY = 300 * (1 - 0.1 / Math.tan(0.4));
        expect(r.x).toBeCloseTo(400, 6);
        // Library matrices are Float32, so allow ~1e-4 px of rounding.
        expect(r.y).toBeCloseTo(expectedY, 4);
        expect(r.visible).toBe(true);
    });

    it("never marks a point behind the camera visible", () => {
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        expect(labelPosition(cam, fakeCanvas(800, 600), { x: 0, y: 0, z: -10 }).visible).toBe(false);
        expect(labelPosition(cam, fakeCanvas(800, 600), { x: 0, y: 0, z: -1e6 }).visible).toBe(false);
    });

    it("treats a point level with the camera plane as not visible", () => {
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        expect(labelPosition(cam, fakeCanvas(800, 600), { x: 0, y: 0, z: 0 }).visible).toBe(false);
    });

    it("reports an in-front point outside the picture with its off-edge position", () => {
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        const r = labelPosition(cam, fakeCanvas(800, 600), { x: 100, y: 0, z: 10 });
        expect(r.visible).toBe(false);
        expect(r.x).toBeGreaterThan(800); // past the right edge, not clamped
        expect(r.y).toBeCloseTo(300, 6);
    });

    it("counts points beyond the far clipping plane as visible", () => {
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        expect(cam.farPlane).toBe(10000);
        const r = labelPosition(cam, fakeCanvas(800, 600), { x: 0, y: 0, z: 50000 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400, 6);
        expect(r.y).toBeCloseTo(300, 6);
    });

    it("returns CSS pixels when the backing store is larger than the layout size", () => {
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        const r = labelPosition(cam, fakeCanvas(1600, 1200, 800, 600), { x: 0, y: 0, z: 10 });
        expect(r.x).toBeCloseTo(400, 6);
        expect(r.y).toBeCloseTo(300, 6);
        expect(r.visible).toBe(true);
    });

    it("is not visible for a non-finite point", () => {
        const cam = cameraAt({ x: 0, y: 0, z: 0 });
        expect(labelPosition(cam, fakeCanvas(800, 600), { x: NaN, y: 0, z: 10 }).visible).toBe(false);
    });

    it("projects correctly with a floating-origin camera far from the world origin", () => {
        const base = { x: 1_000_000, y: 0, z: 0 };
        const cam = cameraAt(base) as Camera & { _useFloatingOrigin?: boolean };
        cam._useFloatingOrigin = true;
        const r = labelPosition(cam, fakeCanvas(800, 600), { x: base.x, y: 0, z: 10 });
        expect(r.x).toBeCloseTo(400, 3);
        expect(r.y).toBeCloseTo(300, 3);
        expect(r.visible).toBe(true);
    });
});
