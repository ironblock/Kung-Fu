import { describe, expect, it } from "vitest";
import { createFreeCamera, enableOrthographicCamera } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position.ts";

// Backing store is 2x the CSS size, like a devicePixelRatio = 2 display.
function fakeCanvas(cssW = 400, cssH = 200, dpr = 2): HTMLCanvasElement {
    return { width: cssW * dpr, height: cssH * dpr, clientWidth: cssW, clientHeight: cssH } as unknown as HTMLCanvasElement;
}

function camera(): Camera {
    const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
    cam.nearPlane = 0.5;
    cam.farPlane = 100;
    return cam;
}

describe("labelPosition", () => {
    it("puts the look-at target at the canvas centre in CSS pixels", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 0, y: 0, z: 0 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(200, 3);
        expect(r.y).toBeCloseTo(100, 3);
    });

    it("maps +x to the right and +y upwards", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 1, y: 1, z: 0 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeGreaterThan(200);
        expect(r.y).toBeLessThan(100);
    });

    it("counts points beyond the far plane as visible", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 0, y: 0, z: 5000 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(200, 3);
        expect(r.y).toBeCloseTo(100, 3);
    });

    it("counts points nearer than the near plane as visible", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 0, y: 0, z: -9.9 });
        expect(r.visible).toBe(true);
    });

    it("keeps unclamped coordinates for in-front points outside the picture", () => {
        const r = labelPosition(camera(), fakeCanvas(), { x: 1000, y: 0, z: 0 });
        expect(r.visible).toBe(false);
        expect(r.x).toBeGreaterThan(400);
        expect(r.y).toBeCloseTo(100, 3);
    });

    it("never shows points behind the camera", () => {
        for (const p of [{ x: 0, y: 0, z: -20 }, { x: 0.01, y: 0, z: -11 }, { x: 0, y: 0, z: -10 }]) {
            expect(labelPosition(camera(), fakeCanvas(), p).visible).toBe(false);
        }
    });

    it("matches absolute results under floating origin", () => {
        const far = createFreeCamera({ x: 1e5, y: 50, z: 1e5 }, { x: 1e5 + 10, y: 40, z: 1e5 + 30 });
        far.farPlane = 100;
        const p = { x: 1e5 + 20, y: 30, z: 1e5 + 60 };
        const a = labelPosition(far, fakeCanvas(), p);
        (far as unknown as { _useFloatingOrigin: boolean; _viewVer: number })._useFloatingOrigin = true;
        (far as unknown as { _viewVer: number })._viewVer = -1;
        (far as unknown as { _projFov: undefined })._projFov = undefined;
        const b = labelPosition(far, fakeCanvas(), p);
        expect(a.visible).toBe(true);
        expect(b.visible).toBe(true);
        expect(b.x).toBeCloseTo(a.x, 1);
        expect(b.y).toBeCloseTo(a.y, 1);
    });

    it("handles orthographic cameras, including behind-camera points", () => {
        const cam = camera();
        enableOrthographicCamera(cam, { left: -5, right: 5, top: 2.5, bottom: -2.5 });
        expect(labelPosition(cam, fakeCanvas(), { x: 0, y: 0, z: 500 }).visible).toBe(true);
        expect(labelPosition(cam, fakeCanvas(), { x: 0, y: 0, z: -20 }).visible).toBe(false);
    });

    it("reports nothing visible on a zero-size or unlaid-out canvas", () => {
        expect(labelPosition(camera(), fakeCanvas(0, 0), { x: 0, y: 0, z: 0 }).visible).toBe(false);
        const hidden = { width: 300, height: 150, clientWidth: 0, clientHeight: 0 } as unknown as HTMLCanvasElement;
        expect(labelPosition(camera(), hidden, { x: 0, y: 0, z: 0 }).visible).toBe(false);
    });
});
