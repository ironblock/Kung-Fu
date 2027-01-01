import { describe, expect, it } from "vitest";
import { createFreeCamera, enableOrthographicCamera } from "@babylonjs/lite";
import { labelPosition } from "./label-position.ts";

// 2x device pixel ratio: 800x600 CSS pixels, 1600x1200 backing pixels.
function fakeCanvas(cssW = 800, cssH = 600, dpr = 2): HTMLCanvasElement {
    return { width: cssW * dpr, height: cssH * dpr, clientWidth: cssW, clientHeight: cssH } as HTMLCanvasElement;
}

describe("labelPosition", () => {
    const camera = () => createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });

    it("puts a point straight ahead at the canvas centre in CSS pixels", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 0, y: 0, z: 10 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400, 6);
        expect(r.y).toBeCloseTo(300, 6);
    });

    it("keeps points beyond the far plane visible", () => {
        const cam = camera();
        cam.farPlane = 100;
        const r = labelPosition(cam, fakeCanvas(), { x: 0, y: 1000, z: 5000 });
        expect(r.visible).toBe(true);
        expect(r.y).toBeLessThan(300); // up is up
    });

    it("keeps points nearer than the near plane visible when in front", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 0, y: 0, z: 0.1 });
        expect(r.visible).toBe(true);
    });

    it("reports in-front but off-picture points as not visible, with extrapolated coordinates", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 1000, y: 0, z: 10 });
        expect(r.visible).toBe(false);
        expect(Number.isFinite(r.x)).toBe(true);
        expect(Math.abs(r.x - 400)).toBeGreaterThan(400);
        expect(r.y).toBeCloseTo(300, 6);
    });

    it("never reports points behind the camera as visible", () => {
        expect(labelPosition(camera(), fakeCanvas(), { x: 0, y: 0, z: -10 }).visible).toBe(false);
        expect(labelPosition(camera(), fakeCanvas(), { x: 0, y: 0, z: 0 }).visible).toBe(false);
        expect(labelPosition(camera(), fakeCanvas(), { x: 0.01, y: 0, z: -1e6 }).visible).toBe(false);
    });

    it("matches the vertical field of view at the top edge", () => {
        const cam = camera();
        const z = 10;
        const yTop = Math.tan(cam.fov / 2) * z;
        const r = labelPosition(cam, fakeCanvas(), { x: 0, y: yTop * 0.999, z });
        expect(r.visible).toBe(true);
        expect(r.y).toBeCloseTo(0.3, 2);
        expect(labelPosition(cam, fakeCanvas(), { x: 0, y: yTop * 1.01, z }).visible).toBe(false);
    });

    it("works for a translated, rotated camera and very distant points", () => {
        const cam = createFreeCamera({ x: 5000, y: 200, z: -3000 }, { x: 5100, y: 200, z: -3000 });
        const r = labelPosition(cam, fakeCanvas(), { x: 5000 + 1e7, y: 200, z: -3000 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400, 3);
        expect(r.y).toBeCloseTo(300, 3);
        expect(labelPosition(cam, fakeCanvas(), { x: 4000, y: 200, z: -3000 }).visible).toBe(false);
    });

    it("falls back to backing pixels when the canvas has no layout size", () => {
        const canvas = { width: 640, height: 480, clientWidth: 0, clientHeight: 0 } as HTMLCanvasElement;
        const r = labelPosition(camera(), canvas, { x: 0, y: 0, z: 10 });
        expect(r).toEqual({ x: 320, y: 240, visible: true });
    });

    it("handles orthographic cameras (behind is still not visible)", () => {
        const cam = camera();
        enableOrthographicCamera(cam, { halfHeight: 10 });
        expect(labelPosition(cam, fakeCanvas(), { x: 0, y: 0, z: 1e6 }).visible).toBe(true);
        expect(labelPosition(cam, fakeCanvas(), { x: 0, y: 0, z: -5 }).visible).toBe(false);
    });
});
